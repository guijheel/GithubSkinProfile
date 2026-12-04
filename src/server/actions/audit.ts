"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { rateLimit } from "@/lib/rate-limit";
import { requireUser } from "@/lib/session";
import {
  GithubApiError,
  createProfileRepository,
  getGithubToken,
  inspectProfileRepository,
  putReadme,
  updateGithubProfile,
} from "@/lib/github";
import {
  analyzeProfile,
  type AuditInput,
  type AuditReport,
  type ProjectCandidate,
  type SkillGroup,
} from "@/lib/audit/analyze";
import { collectAuditInput } from "@/lib/audit/fetch";
import { generateReadme, README_STYLES, type ReadmeSource } from "@/lib/audit/readme";
import type { ActionResult } from "@/server/actions/skins";

function errorMessage(error: unknown) {
  if (error instanceof GithubApiError) {
    if (error.status === 403 || error.status === 404) {
      return `${error.message} Updating your profile requires the \`user\` scope: disconnect and reconnect GitHub to grant it.`;
    }
    return error.message;
  }
  // Never forward database/driver messages to the browser.
  return "The operation failed. Please retry.";
}

export async function runProfileAudit(
  positioningInput?: string,
): Promise<ActionResult<{ auditId: string; report: AuditReport }>> {
  try {
    const user = await requireUser();
    const limit = rateLimit(`audit:${user.id}`, 6, 60_000);
    if (!limit.success) {
      return { ok: false, error: "Too many audits in a row. Wait a minute before retrying." };
    }

    const token = await getGithubToken(user.id);
    if (!token) {
      return { ok: false, error: "Connect your GitHub account before running an audit." };
    }

    const positioning = z.string().trim().max(160).optional().parse(positioningInput);
    const input = await collectAuditInput(token);
    const report = analyzeProfile({ ...input, positioning });

    const row = await db.profileAudit.create({
      data: {
        userId: user.id,
        score: report.score,
        report: report as unknown as Prisma.InputJsonValue,
        input: input as unknown as Prisma.InputJsonValue,
      },
    });

    revalidatePath("/dashboard/audit");
    return { ok: true, data: { auditId: row.id, report } };
  } catch (error) {
    return { ok: false, error: errorMessage(error) };
  }
}

async function loadAudit(auditId: string) {
  const user = await requireUser();
  const row = await db.profileAudit.findFirst({ where: { id: auditId, userId: user.id } });
  if (!row) return null;

  const input = row.input as unknown as AuditInput;
  const report = row.report as unknown as AuditReport;
  const source: ReadmeSource = {
    ...input,
    projects: report.projects as ProjectCandidate[],
    skills: report.skills as SkillGroup[],
  };
  return { user, row, source, report };
}

const readmeRequestSchema = z.object({
  auditId: z.string().min(1),
  styleId: z.string().min(1),
  projects: z.array(z.string().max(120)).max(6).default([]),
});

export async function generateAuditReadme(input: {
  auditId: string;
  styleId: string;
  projects: string[];
}): Promise<
  ActionResult<{ markdown: string; styleLabel: string; projects: ProjectCandidate[] }>
> {
  try {
    const parsedInput = readmeRequestSchema.parse(input);
    const audit = await loadAudit(parsedInput.auditId);
    if (!audit) return { ok: false, error: "This audit no longer exists. Run a new one." };

    const style = README_STYLES.find((entry) => entry.id === parsedInput.styleId);
    if (!style) return { ok: false, error: "Unknown README style." };

    const generated = generateReadme(
      audit.source,
      parsedInput.styleId,
      parsedInput.projects,
    );
    return {
      ok: true,
      data: {
        markdown: generated.markdown,
        styleLabel: generated.style.label,
        projects: generated.projects,
      },
    };
  } catch (error) {
    return { ok: false, error: errorMessage(error) };
  }
}

const applySchema = z.object({
  auditId: z.string().min(1),
  bio: z.string().trim().max(160).optional(),
  applyReadme: z.boolean().default(false),
  styleId: z.string().max(60).optional(),
  projects: z.array(z.string().max(120)).max(6).default([]),
});

export async function applyAuditChanges(input: {
  auditId: string;
  bio?: string;
  applyReadme?: boolean;
  styleId?: string;
  projects?: string[];
}): Promise<
  ActionResult<{
    bioApplied: boolean;
    readmeUrl: string | null;
    notes: string[];
  }>
> {
  try {
    const parsed = applySchema.parse(input);
    if (!parsed.bio && !parsed.applyReadme) {
      return { ok: false, error: "Select at least one change to apply." };
    }

    const audit = await loadAudit(parsed.auditId);
    if (!audit) return { ok: false, error: "This audit no longer exists. Run a new one." };

    const token = await getGithubToken(audit.user.id);
    if (!token) return { ok: false, error: "Reconnect GitHub to apply changes." };

    const limit = rateLimit(`audit-apply:${audit.user.id}`, 5, 60_000);
    if (!limit.success) {
      return { ok: false, error: "Too many writes to GitHub. Wait a minute." };
    }

    const notes: string[] = [];
    let bioApplied = false;
    let readmeUrl: string | null = null;

    if (parsed.bio && parsed.bio !== (audit.source.profile.bio ?? "")) {
      await db.profileSnapshot.create({
        data: {
          userId: audit.user.id,
          kind: "profile",
          payload: {
            name: audit.source.profile.name,
            bio: audit.source.profile.bio,
            location: audit.source.profile.location,
            blog: audit.source.profile.blog,
            company: audit.source.profile.company,
          } as Prisma.InputJsonValue,
        },
      });

      await updateGithubProfile(token, { bio: parsed.bio });
      bioApplied = true;
      notes.push("Bio updated. The previous value is saved in the snapshot list.");
    }

    if (parsed.applyReadme) {
      const style = README_STYLES.find((entry) => entry.id === parsed.styleId) ?? README_STYLES[0]!;
      const generated = generateReadme(audit.source, style.id, parsed.projects);

      await db.profileSnapshot.create({
        data: {
          userId: audit.user.id,
          kind: "readme",
          payload: {
            content: audit.source.readme.content,
            sha: audit.source.readme.sha,
            repoExists: audit.source.readme.repoExists,
            branch: audit.source.readme.branch,
          } as Prisma.InputJsonValue,
        },
      });

      // The README may have changed since the audit: always re-read the SHA.
      let remote = await inspectProfileRepository(audit.source.profile.login, token);
      if (!remote.repoExists) {
        await createProfileRepository(audit.source.profile.login, token);
        remote = await inspectProfileRepository(audit.source.profile.login, token);
        notes.push("Profile repository created.");
      }

      const commit = await putReadme({
        username: audit.source.profile.login,
        token,
        content: generated.markdown,
        sha: remote.sha,
        branch: remote.branch,
        message: "docs: personalize profile README (GitHub Skin Studio)",
      });
      readmeUrl = commit.html_url;
      notes.push(`README published with the “${generated.style.label}” style.`);
    }

    revalidatePath("/dashboard/audit");
    revalidatePath("/dashboard/deployments");
    return { ok: true, data: { bioApplied, readmeUrl, notes } };
  } catch (error) {
    return { ok: false, error: errorMessage(error) };
  }
}

export async function listProfileSnapshots() {
  const user = await requireUser();
  const rows = await db.profileSnapshot.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    take: 20,
  });
  return rows.map((row) => ({
    id: row.id,
    kind: row.kind,
    createdAt: row.createdAt.toISOString(),
    restoredAt: row.restoredAt?.toISOString() ?? null,
  }));
}

export async function restoreProfileSnapshot(
  snapshotId: string,
): Promise<ActionResult<{ restored: "profile" | "readme" }>> {
  try {
    const user = await requireUser();
    const snapshot = await db.profileSnapshot.findFirst({
      where: { id: snapshotId, userId: user.id, restoredAt: null },
    });
    if (!snapshot) return { ok: false, error: "Snapshot not found or already restored." };

    const token = await getGithubToken(user.id);
    if (!token) return { ok: false, error: "Reconnect GitHub to restore a snapshot." };

    const payload = snapshot.payload as Record<string, unknown>;

    if (snapshot.kind === "profile") {
      await updateGithubProfile(token, {
        name: typeof payload.name === "string" ? payload.name : undefined,
        bio: typeof payload.bio === "string" ? payload.bio : undefined,
        location: typeof payload.location === "string" ? payload.location : undefined,
        blog: typeof payload.blog === "string" ? payload.blog : undefined,
        company: typeof payload.company === "string" ? payload.company : undefined,
      });
    } else if (snapshot.kind === "readme") {
      const content = typeof payload.content === "string" ? payload.content : "";
      const remote = await inspectProfileRepository(user.username, token);
      if (!remote.repoExists) {
        return { ok: false, error: "The profile repository no longer exists, so there is nothing to restore." };
      }
      await putReadme({
        username: user.username,
        token,
        content,
        sha: remote.sha,
        branch: remote.branch,
        message: "revert: restore previous profile README",
      });
    } else {
      return { ok: false, error: "Unknown snapshot type." };
    }

    await db.profileSnapshot.update({
      where: { id: snapshot.id },
      data: { restoredAt: new Date() },
    });
    revalidatePath("/dashboard/audit");
    return { ok: true, data: { restored: snapshot.kind as "profile" | "readme" } };
  } catch (error) {
    return { ok: false, error: errorMessage(error) };
  }
}
