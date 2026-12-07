"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { parseSkinConfig } from "@/lib/skin/schema";
import { renderReadme } from "@/lib/skin/render";
import { diffStats, type DiffStats } from "@/lib/diff";
import { logger } from "@/lib/logger";
import { rateLimit } from "@/lib/rate-limit";
import {
  GithubApiError,
  createProfileRepository,
  getGithubToken,
  inspectProfileRepository,
  putReadme,
} from "@/lib/github";
import type { ActionResult } from "@/server/actions/skins";

async function connectionCanWrite(userId: string) {
  const connection = await db.gitHubConnection.findUnique({ where: { userId } });
  if (!connection) return false;
  const scopes = connection.scopes.split(/[\s,]+/).filter(Boolean);
  return scopes.includes("public_repo") || scopes.includes("repo");
}

export type DeploymentPreview = {
  repository: string;
  repoUrl: string;
  repoExists: boolean;
  repoPrivate: boolean;
  branch: string;
  currentReadme: string;
  nextReadme: string;
  sha: string | null;
  diff: DiffStats;
};

export async function prepareDeployment(
  skinId: string,
): Promise<ActionResult<DeploymentPreview>> {
  try {
    const user = await requireUser();
    const skin = await db.skin.findFirst({ where: { id: skinId, userId: user.id } });
    if (!skin) return { ok: false, error: "Skin not found." };

    const token = await getGithubToken(user.id);
    if (!token) {
      return { ok: false, error: "GitHub is not connected. Reconnect your account to publish." };
    }
    if (!(await connectionCanWrite(user.id))) {
      return {
        ok: false,
        error:
          "Your GitHub token is missing the public_repo scope. Reconnect from GitHub Integration to grant write access to public repositories.",
      };
    }

    const remote = await inspectProfileRepository(user.username, token);
    const config = parseSkinConfig(skin.configuration);
    const nextReadme = renderReadme(config, {
      username: user.username,
      name: user.name,
      avatar: user.avatar,
      bio: user.bio,
      location: user.location,
      blog: user.blog,
      email: user.email,
    });

    return {
      ok: true,
      data: {
        repository: `${user.username}/${user.username}`,
        repoUrl: remote.repoUrl,
        repoExists: remote.repoExists,
        repoPrivate: remote.repoPrivate,
        branch: remote.branch,
        currentReadme: remote.content,
        nextReadme,
        sha: remote.sha,
        diff: diffStats(remote.content, nextReadme),
      },
    };
  } catch (error) {
    logger.error("deployment.prepare_failed", { error });
    if (error instanceof GithubApiError) return { ok: false, error: error.message };
    return { ok: false, error: "Could not prepare the deployment." };
  }
}

const applySchema = z.object({
  skinId: z.string().min(1),
  expectedSha: z.string().nullable(),
  createRepo: z.boolean().default(false),
  confirmed: z.literal(true),
});

export type ApplyResult = {
  commitUrl: string;
  commitSha: string;
  repoUrl: string;
  repository: string;
};

export async function applyDeployment(input: unknown): Promise<ActionResult<ApplyResult>> {
  const user = await requireUser().catch(() => null);
  if (!user) return { ok: false, error: "Your session expired. Sign in again." };

  const limit = rateLimit(`deploy:${user.id}`, 10, 60_000);
  if (!limit.success) {
    return { ok: false, error: "Too many deployments. Wait a minute before trying again." };
  }

  const parsed = applySchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "The deployment request was invalid." };
  }
  if (!parsed.data.confirmed) {
    return { ok: false, error: "Deployment must be confirmed." };
  }

  const skin = await db.skin.findFirst({
    where: { id: parsed.data.skinId, userId: user.id },
  });
  if (!skin) return { ok: false, error: "Skin not found." };

  const token = await getGithubToken(user.id);
  if (!token) {
    return { ok: false, error: "GitHub is not connected. Reconnect your account to publish." };
  }
  if (!(await connectionCanWrite(user.id))) {
    return {
      ok: false,
      error:
        "Your GitHub token is missing the public_repo scope. Reconnect from GitHub Integration to grant write permission.",
    };
  }

  const config = parseSkinConfig(skin.configuration);
  const nextReadme = renderReadme(config, {
    username: user.username,
    name: user.name,
    avatar: user.avatar,
    bio: user.bio,
    location: user.location,
    blog: user.blog,
    email: user.email,
  });
  const repository = `${user.username}/${user.username}`;

  try {
    let remote = await inspectProfileRepository(user.username, token);
    let repositoryWasCreated = false;

    if (!remote.repoExists) {
      if (!parsed.data.createRepo) {
        return {
          ok: false,
          error: `The repository ${repository} does not exist yet. Confirm its creation to continue.`,
        };
      }
      await createProfileRepository(user.username, token);
      repositoryWasCreated = true;
      // GitHub needs a moment before the README of an auto-initialised repo is readable.
      remote = await inspectWithRetry(user.username, token);
    }

    if (remote.exists && remote.content.trim() === nextReadme.trim()) {
      return { ok: false, error: "Your README is already up to date with this skin." };
    }

    if (!repositoryWasCreated && remote.exists && parsed.data.expectedSha !== remote.sha) {
      return {
        ok: false,
        error:
          "The README changed on GitHub since this preview loaded. Refresh the preview and review the changes again.",
      };
    }

    const commit = await putReadme({
      username: user.username,
      token,
      content: nextReadme,
      sha: remote.sha,
      branch: remote.branch,
      message: `chore(profile): apply "${skin.name}" skin\n\nGenerated with GitHub Skin Studio.`,
    });

    // Keep a backup of whatever was live before this deployment.
    const lastVersion = await db.skinVersion.aggregate({
      where: { skinId: skin.id },
      _max: { version: true },
    });
    await db.skinVersion.create({
      data: {
        skinId: skin.id,
        userId: user.id,
        content: remote.content,
        config: skin.configuration as Prisma.InputJsonValue,
        version: (lastVersion._max.version ?? 0) + 1,
        message: remote.exists
          ? `Backup before deploy (${new Date().toISOString()})`
          : "Initial README backup (empty before first deploy)",
      },
    });

    await db.deployment.create({
      data: {
        skinId: skin.id,
        userId: user.id,
        repository,
        commitSha: commit.sha,
        status: "success",
        deployedAt: new Date(),
      },
    });

    await db.user.update({
      where: { id: user.id },
      data: { lastSyncedAt: new Date() },
    });

    // The generating config is kept as the active skin, with the published README stored.
    await db.$transaction([
      db.skin.updateMany({ where: { userId: user.id }, data: { isActive: false } }),
      db.skin.update({ where: { id: skin.id }, data: { isActive: true, readme: nextReadme } }),
    ]);

    revalidatePath("/dashboard");
    revalidatePath("/dashboard/deployments");
    revalidatePath(`/dashboard/editor/${skin.id}`);

    return {
      ok: true,
      data: {
        commitUrl: commit.html_url,
        commitSha: commit.sha,
        repoUrl: `https://github.com/${repository}`,
        repository,
      },
    };
  } catch (error) {
    const message =
      error instanceof GithubApiError
        ? error.message
        : "The GitHub deployment failed. Nothing was published.";

    await db.deployment
      .create({
        data: {
          skinId: skin.id,
          userId: user.id,
          repository,
          status: "failed",
          error: message.slice(0, 500),
        },
      })
      .catch(() => undefined);

    logger.error("deployment.apply_failed", { error });
    return { ok: false, error: message };
  }
}

async function inspectWithRetry(username: string, token: string) {
  let remote = await inspectProfileRepository(username, token);
  for (let attempt = 0; attempt < 3 && !remote.exists; attempt += 1) {
    await new Promise((resolve) => setTimeout(resolve, 500));
    remote = await inspectProfileRepository(username, token);
  }
  return remote;
}

export async function restoreVersion(versionId: string): Promise<ActionResult> {
  try {
    const user = await requireUser();
    const version = await db.skinVersion.findFirst({
      where: { id: versionId, userId: user.id },
      include: { skin: true },
    });
    if (!version) return { ok: false, error: "Version not found." };

    const config = parseSkinConfig(version.config ?? version.skin.configuration);
    await db.skin.update({
      where: { id: version.skinId },
      data: {
        configuration: config as unknown as Prisma.InputJsonValue,
        colors: config.theme as unknown as Prisma.InputJsonValue,
        readme: version.content,
      },
    });

    revalidatePath("/dashboard/deployments");
    revalidatePath(`/dashboard/editor/${version.skinId}`);
    return { ok: true };
  } catch {
    return { ok: false, error: "Could not restore this version." };
  }
}

export async function deleteVersion(versionId: string): Promise<ActionResult> {
  try {
    const user = await requireUser();
    await db.skinVersion.deleteMany({ where: { id: versionId, userId: user.id } });
    revalidatePath("/dashboard/deployments");
    return { ok: true };
  } catch {
    return { ok: false, error: "Could not delete this version." };
  }
}
