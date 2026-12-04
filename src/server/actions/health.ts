"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { rateLimit } from "@/lib/rate-limit";
import { requireUser } from "@/lib/session";
import { GithubApiError, githubRequest, getGithubToken } from "@/lib/github";
import { fetchRepoSnapshot, type ScanMode } from "@/lib/health/fetch";
import { parseManifests, queryOsv } from "@/lib/health/osv";
import { reportToMarkdown, scanRepository, type HealthReport } from "@/lib/health/scan";
import { applyFixProposals, buildFixProposals, type FixProposal } from "@/lib/health/fixes";
import type { ActionResult } from "@/server/actions/skins";

export type RepoOption = {
  owner: string;
  name: string;
  fullName: string;
  private: boolean;
  archived: boolean;
  language: string | null;
  stars: number;
  pushedAt: string | null;
};

export type RepoAuditSummary = {
  id: string;
  commitSha: string;
  mode: string;
  overall: number | null;
  coverage: number;
  findings: number;
  createdAt: string;
};

function errorMessage(error: unknown) {
  if (error instanceof GithubApiError) {
    if (error.status === 401) {
      return "GitHub rejected the token. Reconnect your account.";
    }
    if (error.status === 403) {
      return `${error.message} Private repositories need the \`repo\` scope; reconnect GitHub to grant it.`;
    }
    if (error.status === 404) {
      return "Repository not found, or your token cannot read it. Private repositories require the `repo` scope.";
    }
    if (error.status === 409) {
      return "This repository is empty: there is nothing to scan yet.";
    }
    return error.message;
  }
  // Never forward database/driver messages to the browser.
  return "The scan failed. Please retry.";
}

export async function listAuditableRepositories(): Promise<ActionResult<RepoOption[]>> {
  try {
    const user = await requireUser();
    const token = await getGithubToken(user.id);
    if (!token) {
      return { ok: false, error: "Connect your GitHub account before scanning a repository." };
    }

    const repos = await githubRequest<
      Array<{
        name: string;
        full_name: string;
        private: boolean;
        archived: boolean;
        language: string | null;
        stargazers_count: number;
        pushed_at: string | null;
        owner: { login: string };
      }>
    >("/user/repos?per_page=100&sort=pushed&affiliation=owner,collaborator,organization_member", token);

    return {
      ok: true,
      data: repos.map((repo) => ({
        owner: repo.owner.login,
        name: repo.name,
        fullName: repo.full_name,
        private: repo.private,
        archived: repo.archived,
        language: repo.language,
        stars: repo.stargazers_count,
        pushedAt: repo.pushed_at,
      })),
    };
  } catch (error) {
    return { ok: false, error: errorMessage(error) };
  }
}

const scanRequestSchema = z.object({
  owner: z.string().min(1).max(100),
  repo: z.string().min(1).max(100),
  mode: z.enum(["quick", "full"]),
});

export async function scanRepositoryHealth(
  input: unknown,
): Promise<
  ActionResult<{ report: HealthReport; proposals: FixProposal[]; auditId: string; history: RepoAuditSummary[] }>
> {
  try {
    const user = await requireUser();
    const limit = rateLimit(`health:${user.id}`, 4, 60_000);
    if (!limit.success) {
      return { ok: false, error: "Too many scans in a row. Wait a minute before retrying." };
    }

    const token = await getGithubToken(user.id);
    if (!token) {
      return { ok: false, error: "Connect your GitHub account before scanning a repository." };
    }

    const parsed = scanRequestSchema.parse(input);
    const mode: ScanMode = parsed.mode;
    const snapshot = await fetchRepoSnapshot({ owner: parsed.owner, repo: parsed.repo, token, mode });
    const dependencies = parseManifests(snapshot.files);
    const osv = await queryOsv(dependencies);
    const report = scanRepository({ snapshot, mode, dependencies: { total: dependencies.length, osv } });
    const proposals = buildFixProposals(snapshot, report);

    const row = await db.repoAudit.create({
      data: {
        userId: user.id,
        owner: report.repository.owner,
        name: report.repository.name,
        commitSha: report.repository.commitSha,
        mode: report.mode,
        overall: report.overall,
        coverage: report.coverage,
        findings: report.findings.length,
        report: report as unknown as Prisma.InputJsonValue,
      },
    });

    const history = await listRepoAuditsInternal(user.id, report.repository.owner, report.repository.name);

    revalidatePath("/dashboard/project-health");
    return { ok: true, data: { report, proposals, auditId: row.id, history } };
  } catch (error) {
    return { ok: false, error: errorMessage(error) };
  }
}

async function listRepoAuditsInternal(userId: string, owner: string, name: string): Promise<RepoAuditSummary[]> {
  const rows = await db.repoAudit.findMany({
    where: { userId, owner, name },
    orderBy: { createdAt: "desc" },
    take: 10,
  });
  return rows.map((row) => ({
    id: row.id,
    commitSha: row.commitSha,
    mode: row.mode,
    overall: row.overall,
    coverage: row.coverage,
    findings: row.findings,
    createdAt: row.createdAt.toISOString(),
  }));
}

const applyRequestSchema = z.object({
  owner: z.string().min(1).max(100),
  repo: z.string().min(1).max(100),
  fixIds: z.array(z.string().min(1)).min(1).max(6),
});

export async function applyHealthFixes(input: unknown): Promise<
  ActionResult<{
    branch: string;
    pullRequestUrl: string | null;
    applied: Array<{ path: string; status: string; reason?: string }>;
  }>
> {
  try {
    const user = await requireUser();
    const limit = rateLimit(`health-fix:${user.id}`, 3, 60_000);
    if (!limit.success) {
      return { ok: false, error: "Too many fix attempts. Wait a minute before retrying." };
    }

    const token = await getGithubToken(user.id);
    if (!token) {
      return { ok: false, error: "Connect your GitHub account first." };
    }

    const parsed = applyRequestSchema.parse(input);

    // Re-read the repository right before writing: the branch must be created
    // from the current commit and existing files must never be overwritten.
    const snapshot = await fetchRepoSnapshot({
      owner: parsed.owner,
      repo: parsed.repo,
      token,
      mode: "quick",
    });
    const dependencies = parseManifests(snapshot.files);
    // Fix generation only needs repository-hygiene findings; advisories are not
    // re-queried here because no dependency is touched.
    const report = scanRepository({
      snapshot,
      mode: "quick",
      dependencies: {
        total: dependencies.length,
        osv: { status: "skipped", queried: 0, vulnerabilities: [], reason: "Not queried during fix generation." },
      },
    });
    const proposals = buildFixProposals(snapshot, report);

    const known = new Set(proposals.map((proposal) => proposal.id));
    const unknown = parsed.fixIds.filter((id) => !known.has(id));
    if (unknown.length > 0) {
      return { ok: false, error: "A requested fix is no longer available. Run the scan again." };
    }

    const result = await applyFixProposals({
      token,
      snapshot,
      proposals,
      fixIds: parsed.fixIds,
    });

    return {
      ok: true,
      data: {
        branch: result.branch,
        pullRequestUrl: result.pullRequestUrl,
        applied: [...result.applied, ...result.skipped],
      },
    };
  } catch (error) {
    return { ok: false, error: errorMessage(error) };
  }
}

export async function listRepoAudits(
  ownerInput: string,
  repoInput: string,
): Promise<ActionResult<RepoAuditSummary[]>> {
  try {
    const user = await requireUser();
    const parsed = z
      .object({ owner: z.string().min(1).max(100), repo: z.string().min(1).max(100) })
      .parse({ owner: ownerInput, repo: repoInput });
    const history = await listRepoAuditsInternal(user.id, parsed.owner, parsed.repo);
    return { ok: true, data: history };
  } catch (error) {
    return { ok: false, error: errorMessage(error) };
  }
}

export async function exportHealthReport(auditId: string): Promise<ActionResult<{ filename: string; markdown: string }>> {
  try {
    const user = await requireUser();
    const row = await db.repoAudit.findFirst({ where: { id: auditId, userId: user.id } });
    if (!row) return { ok: false, error: "Report not found." };
    const report = row.report as unknown as HealthReport;
    return {
      ok: true,
      data: {
        filename: `${row.owner}-${row.name}-${row.commitSha.slice(0, 7)}.md`,
        markdown: reportToMarkdown(report),
      },
    };
  } catch (error) {
    return { ok: false, error: errorMessage(error) };
  }
}
