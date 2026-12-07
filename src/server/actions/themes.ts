"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { randomToken } from "@/lib/crypto";
import { logger } from "@/lib/logger";
import { rateLimit } from "@/lib/rate-limit";
import { requireUser } from "@/lib/session";
import { getGithubToken, getRepository, createUserRepository, getFileSha, putFile } from "@/lib/github";
import { parseSkinConfig } from "@/lib/skin/schema";
import {
  parseThemeDocument,
  slugifyTheme,
  THEME_SCHEMA_VERSION,
  type ThemeDocument,
} from "@/lib/themes/schema";
import { getBuiltinTheme } from "@/lib/themes/builtin";
import { themeToSkinConfig, type ThemeProfileInput } from "@/lib/themes/convert";
import { applyThemeToSkinConfig } from "@/lib/themes/apply";
import { fetchRemoteTheme, fetchThemeFromGithub } from "@/lib/themes/io";
import type { ActionResult } from "@/server/actions/skins";

const THEME_SOURCE_PREFIX = "builtin:";

function bumpPatch(version: string) {
  const [major = 1, minor = 0, patch = 0] = version.split(".").map(Number);
  return `${major}.${minor}.${(patch || 0) + 1}`;
}

type ResolvedTheme = {
  document: ThemeDocument;
  name: string;
  description: string | null;
  category: string;
  tags: string[];
  version: string;
  recordId: string | null;
  author: string;
  authorUrl: string;
};

async function resolveTheme(
  userId: string,
  source: string,
  options: { allowPublic?: boolean } = {},
): Promise<ResolvedTheme | null> {
  if (source.startsWith(THEME_SOURCE_PREFIX)) {
    const builtin = getBuiltinTheme(source.slice(THEME_SOURCE_PREFIX.length));
    if (!builtin) return null;
    return {
      document: builtin.theme,
      name: builtin.theme.name,
      description: builtin.theme.description,
      category: builtin.theme.category,
      tags: builtin.theme.tags,
      version: builtin.version,
      recordId: null,
      author: builtin.author,
      authorUrl: "",
    };
  }

  const row = await db.theme.findFirst({
    where: {
      id: source,
      ...(options.allowPublic ? { OR: [{ userId }, { isPublic: true }] } : { userId }),
    },
  });
  if (!row) return null;

  const parsed = parseThemeDocument(row.document);
  const document = parsed.ok ? parsed.theme : null;
  if (!document) return null;

  return {
    document,
    name: row.name,
    description: row.description,
    category: row.category,
    tags: row.tags,
    version: row.version,
    recordId: row.id,
    author: document.author,
    authorUrl: document.authorUrl,
  };
}

async function createThemeRecord(params: {
  userId: string;
  document: ThemeDocument;
  source?: string;
  isDefault?: boolean;
}) {
  const user = await db.user.findUnique({ where: { id: params.userId } });
  const document: ThemeDocument = {
    ...params.document,
    schemaVersion: THEME_SCHEMA_VERSION,
    author: params.document.author || user?.name || user?.username || "Anonymous",
  };

  return db.theme.create({
    data: {
      userId: params.userId,
      name: document.name,
      description: document.description || null,
      category: document.category,
      tags: document.tags,
      slug: `${slugifyTheme(document.name)}-${randomToken(4).slice(0, 8)}`,
      document: document as unknown as Prisma.InputJsonValue,
      colors: document.colors as unknown as Prisma.InputJsonValue,
      version: document.version,
      isDefault: params.isDefault ?? false,
      source: params.source ?? null,
    },
  });
}

export async function createTheme(input: {
  document: unknown;
  source?: string;
}): Promise<ActionResult<{ id: string }>> {
  try {
    const user = await requireUser();
    const parsed = parseThemeDocument(input.document);
    if (!parsed.ok) {
      return { ok: false, error: parsed.error };
    }
    const existingCount = await db.theme.count({ where: { userId: user.id } });
    const row = await createThemeRecord({
      userId: user.id,
      document: parsed.theme,
      source: input.source,
      isDefault: existingCount === 0,
    });
    await db.themeVersion.create({
      data: {
        themeId: row.id,
        userId: user.id,
        snapshot: parsed.theme as unknown as Prisma.InputJsonValue,
        version: row.version,
        message: "Theme created",
      },
    });

    revalidatePath("/dashboard/themes");
    return { ok: true, data: { id: row.id } };
  } catch (error) {
    if (error instanceof Error && error.message === "UNAUTHENTICATED") {
      return { ok: false, error: "Your session expired. Sign in again." };
    }
    logger.error("theme.create_failed", { error });
    return { ok: false, error: "Could not create the theme." };
  }
}

const saveThemeSchema = z.object({
  id: z.string().min(1),
  document: z.unknown(),
  createVersion: z.boolean().default(true),
  message: z.string().max(200).optional(),
});

export async function saveTheme(input: unknown): Promise<ActionResult<{ version: string }>> {
  try {
    const user = await requireUser();
    const parsedInput = saveThemeSchema.safeParse(input);
    if (!parsedInput.success) return { ok: false, error: "Invalid save request." };

    const existing = await db.theme.findFirst({
      where: { id: parsedInput.data.id, userId: user.id },
    });
    if (!existing) return { ok: false, error: "Theme not found." };

    const parsed = parseThemeDocument(parsedInput.data.document);
    if (!parsed.ok) return { ok: false, error: parsed.error };

    const version = parsedInput.data.createVersion
      ? parsed.theme.version === existing.version
        ? bumpPatch(existing.version)
        : parsed.theme.version
      : existing.version;

    const document: ThemeDocument = { ...parsed.theme, version };

    await db.theme.update({
      where: { id: existing.id },
      data: {
        name: document.name,
        description: document.description || null,
        category: document.category,
        tags: document.tags,
        document: document as unknown as Prisma.InputJsonValue,
        colors: document.colors as unknown as Prisma.InputJsonValue,
        version,
      },
    });

    if (parsedInput.data.createVersion) {
      await db.themeVersion.create({
        data: {
          themeId: existing.id,
          userId: user.id,
          snapshot: document as unknown as Prisma.InputJsonValue,
          version,
          message: parsedInput.data.message ?? "Theme saved",
        },
      });
    }

    revalidatePath("/dashboard/themes");
    revalidatePath(`/dashboard/themes/${existing.id}`);
    return { ok: true, data: { version } };
  } catch (error) {
    if (error instanceof Error && error.message === "UNAUTHENTICATED") {
      return { ok: false, error: "Your session expired. Sign in again." };
    }
    logger.error("theme.save_failed", { error });
    return { ok: false, error: "Could not save the theme." };
  }
}

export async function duplicateTheme(source: string): Promise<ActionResult<{ id: string }>> {
  try {
    const user = await requireUser();
    const resolved = await resolveTheme(user.id, source, { allowPublic: true });
    if (!resolved) return { ok: false, error: "Theme not found." };

    const row = await createThemeRecord({
      userId: user.id,
      document: { ...resolved.document, name: `${resolved.name} copy`.slice(0, 80), version: "1.0.0" },
      source: source.startsWith(THEME_SOURCE_PREFIX) ? `builtin:${resolved.document.id ?? ""}` : `theme:${source}`,
    });
    await db.themeVersion.create({
      data: {
        themeId: row.id,
        userId: user.id,
        snapshot: resolved.document as unknown as Prisma.InputJsonValue,
        version: row.version,
        message: "Duplicated theme",
      },
    });
    if (resolved.recordId) {
      await db.theme.update({
        where: { id: resolved.recordId },
        data: { installs: { increment: 1 } },
      });
    }

    revalidatePath("/dashboard/themes");
    return { ok: true, data: { id: row.id } };
  } catch (error) {
    logger.error("theme.duplicate_failed", { error });
    return { ok: false, error: "Could not duplicate the theme." };
  }
}

export async function deleteTheme(themeId: string): Promise<ActionResult> {
  try {
    const user = await requireUser();
    const result = await db.theme.deleteMany({ where: { id: themeId, userId: user.id } });
    if (result.count === 0) return { ok: false, error: "Theme not found." };
    revalidatePath("/dashboard/themes");
    return { ok: true };
  } catch {
    return { ok: false, error: "Could not delete the theme." };
  }
}

export async function setDefaultTheme(themeId: string): Promise<ActionResult> {
  try {
    const user = await requireUser();
    const theme = await db.theme.findFirst({ where: { id: themeId, userId: user.id } });
    if (!theme) return { ok: false, error: "Theme not found." };
    await db.$transaction([
      db.theme.updateMany({ where: { userId: user.id }, data: { isDefault: false } }),
      db.theme.update({ where: { id: theme.id }, data: { isDefault: true } }),
    ]);
    revalidatePath("/dashboard/themes");
    return { ok: true };
  } catch {
    return { ok: false, error: "Could not set the default theme." };
  }
}

export async function toggleThemeFavorite(themeId: string): Promise<ActionResult<{ favorite: boolean }>> {
  try {
    const user = await requireUser();
    const theme = await db.theme.findFirst({ where: { id: themeId, userId: user.id } });
    if (!theme) return { ok: false, error: "Theme not found." };
    const updated = await db.theme.update({
      where: { id: theme.id },
      data: { isFavorite: !theme.isFavorite },
    });
    revalidatePath("/dashboard/themes");
    return { ok: true, data: { favorite: updated.isFavorite } };
  } catch {
    return { ok: false, error: "Could not update the favorite." };
  }
}

export async function setThemeVisibility(themeId: string, isPublic: boolean): Promise<ActionResult> {
  try {
    const user = await requireUser();
    const theme = await db.theme.findFirst({ where: { id: themeId, userId: user.id } });
    if (!theme) return { ok: false, error: "Theme not found." };
    await db.theme.update({ where: { id: theme.id }, data: { isPublic } });
    revalidatePath("/dashboard/themes");
    revalidatePath(`/theme/${theme.slug}`);
    return { ok: true };
  } catch {
    return { ok: false, error: "Could not update the visibility." };
  }
}

const importSchema = z.object({
  document: z.unknown(),
  source: z.string().max(500).optional(),
});

export async function importTheme(input: unknown): Promise<ActionResult<{ id: string }>> {
  try {
    const user = await requireUser();
    const parsedInput = importSchema.safeParse(input);
    if (!parsedInput.success) return { ok: false, error: "Invalid import payload." };

    const parsed = parseThemeDocument(parsedInput.data.document);
    if (!parsed.ok) {
      return {
        ok: false,
        error: parsed.issues?.length ? `${parsed.error} ${parsed.issues[0]}` : parsed.error,
      };
    }

    const row = await createThemeRecord({
      userId: user.id,
      document: parsed.theme,
      source: parsedInput.data.source ?? "import",
    });
    await db.themeVersion.create({
      data: {
        themeId: row.id,
        userId: user.id,
        snapshot: parsed.theme as unknown as Prisma.InputJsonValue,
        version: row.version,
        message: "Imported theme",
      },
    });

    revalidatePath("/dashboard/themes");
    return { ok: true, data: { id: row.id } };
  } catch (error) {
    logger.error("theme.import_failed", { error });
    return { ok: false, error: "Could not import the theme." };
  }
}

const remoteImportSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("url"), url: z.string().trim().max(500) }),
  z.object({
    kind: z.literal("github"),
    repository: z.string().trim().max(200),
    path: z.string().trim().max(200).optional(),
    branch: z.string().trim().max(80).optional(),
  }),
]);

/** Fetches and validates a remote theme for preview. Nothing is stored yet. */
export async function previewRemoteTheme(
  input: unknown,
): Promise<ActionResult<{ document: ThemeDocument; source: string }>> {
  try {
    const user = await requireUser();
    const limit = rateLimit(`theme-import:${user.id}`, 10, 60_000);
    if (!limit.success) return { ok: false, error: "Too many imports. Wait a minute." };

    const parsed = remoteImportSchema.safeParse(input);
    if (!parsed.success) return { ok: false, error: "Invalid import request." };

    const fetched =
      parsed.data.kind === "url"
        ? await fetchRemoteTheme(parsed.data.url)
        : await fetchThemeFromGithub({
            repository: parsed.data.repository,
            path: parsed.data.path,
            branch: parsed.data.branch,
          });

    const document = parseThemeDocument(fetched.document);
    if (!document.ok) {
      return {
        ok: false,
        error: document.issues?.length
          ? `${document.error} ${document.issues[0]}`
          : document.error,
      };
    }
    return { ok: true, data: { document: document.theme, source: fetched.source } };
  } catch (error) {
    if (error instanceof Error && error.message === "UNAUTHENTICATED") {
      return { ok: false, error: "Your session expired." };
    }
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Could not fetch this theme.",
    };
  }
}

export async function restoreThemeVersion(
  versionId: string,
): Promise<ActionResult<{ theme: ThemeDocument }>> {
  try {
    const user = await requireUser();
    const version = await db.themeVersion.findFirst({
      where: { id: versionId, userId: user.id },
      include: { theme: true },
    });
    if (!version) return { ok: false, error: "Version not found." };

    const parsed = parseThemeDocument(version.snapshot);
    if (!parsed.ok) return { ok: false, error: "This snapshot is corrupted." };

    await db.theme.update({
      where: { id: version.themeId },
      data: {
        name: parsed.theme.name,
        description: parsed.theme.description || null,
        category: parsed.theme.category,
        tags: parsed.theme.tags,
        document: parsed.theme as unknown as Prisma.InputJsonValue,
        colors: parsed.theme.colors as unknown as Prisma.InputJsonValue,
        version: bumpPatch(version.theme.version),
      },
    });
    await db.themeVersion.create({
      data: {
        themeId: version.themeId,
        userId: user.id,
        snapshot: parsed.theme as unknown as Prisma.InputJsonValue,
        version: bumpPatch(version.theme.version),
        message: `Restored from ${version.version}`,
      },
    });

    revalidatePath("/dashboard/themes");
    revalidatePath(`/dashboard/themes/${version.themeId}`);
    return { ok: true, data: { theme: parsed.theme } };
  } catch (error) {
    logger.error("theme.restore_failed", { error });
    return { ok: false, error: "Could not restore this version." };
  }
}

const applySchema = z.object({
  source: z.string().min(1),
  skinId: z.string().min(1).optional(),
});

export async function applyTheme(input: unknown): Promise<ActionResult<{ skinId: string }>> {
  try {
    const user = await requireUser();
    const parsedInput = applySchema.safeParse(input);
    if (!parsedInput.success) return { ok: false, error: "Invalid apply request." };

    const resolved = await resolveTheme(user.id, parsedInput.data.source, { allowPublic: true });
    if (!resolved) return { ok: false, error: "Theme not found." };

    if (parsedInput.data.skinId) {
      const skin = await db.skin.findFirst({
        where: { id: parsedInput.data.skinId, userId: user.id },
      });
      if (!skin) return { ok: false, error: "Skin not found." };
      const existingConfig = parseSkinConfig(skin.configuration);
      // Presentation only: identity, about, sections, widgets and footer stay untouched.
      const nextConfig = applyThemeToSkinConfig(existingConfig, resolved.document);
      await db.skin.update({
        where: { id: skin.id },
        data: {
          colors: nextConfig.theme as unknown as Prisma.InputJsonValue,
          configuration: nextConfig as unknown as Prisma.InputJsonValue,
        },
      });
      if (resolved.recordId) {
        await db.theme.update({
          where: { id: resolved.recordId },
          data: { installs: { increment: 1 } },
        });
      }
      revalidatePath("/dashboard");
      revalidatePath(`/dashboard/editor/${skin.id}`);
      return { ok: true, data: { skinId: skin.id } };
    }

    // A new skin is the only case where profile content is initialized from the theme.
    const profile: ThemeProfileInput = {
      username: user.username,
      name: user.name,
      bio: user.bio,
      location: user.location,
      blog: user.blog,
      email: user.email,
    };
    const config = themeToSkinConfig(resolved.document, profile);

    const skinCount = await db.skin.count({ where: { userId: user.id } });
    const skin = await db.skin.create({
      data: {
        userId: user.id,
        name: `${resolved.name} skin`.slice(0, 80),
        description: resolved.description ?? `Theme: ${resolved.name}`,
        templateId: `theme:${resolved.recordId ?? resolved.document.id ?? "builtin"}`,
        colors: config.theme as unknown as Prisma.InputJsonValue,
        configuration: config as unknown as Prisma.InputJsonValue,
        isActive: skinCount === 0,
        slug: `${slugifyTheme(resolved.name)}-${randomToken(4).slice(0, 8)}`,
      },
    });

    if (resolved.recordId) {
      await db.theme.update({
        where: { id: resolved.recordId },
        data: {
          installs: { increment: 1 },
          isFavorite: true,
        },
      });
    }

    revalidatePath("/dashboard");
    revalidatePath("/dashboard/skins");
    revalidatePath("/dashboard/themes");
    return { ok: true, data: { skinId: skin.id } };
  } catch (error) {
    logger.error("theme.apply_failed", { error });
    return { ok: false, error: "Could not apply the theme." };
  }
}

export async function toggleThemeLike(themeId: string): Promise<ActionResult<{ liked: boolean }>> {
  try {
    const user = await requireUser();
    const theme = await db.theme.findFirst({ where: { id: themeId, isPublic: true } });
    if (!theme) return { ok: false, error: "Theme not found in the community gallery." };

    const existing = await db.themeLike.findUnique({
      where: { themeId_userId: { themeId, userId: user.id } },
    });
    if (existing) {
      await db.themeLike.delete({ where: { id: existing.id } });
      return { ok: true, data: { liked: false } };
    }
    await db.themeLike.create({ data: { themeId, userId: user.id } });
    return { ok: true, data: { liked: true } };
  } catch {
    return { ok: false, error: "Could not update your like." };
  }
}

export async function rateTheme(themeId: string, value: number): Promise<ActionResult> {
  try {
    const user = await requireUser();
    if (!Number.isInteger(value) || value < 1 || value > 5) {
      return { ok: false, error: "Ratings must be between 1 and 5." };
    }
    const theme = await db.theme.findFirst({ where: { id: themeId, isPublic: true } });
    if (!theme) return { ok: false, error: "Theme not found." };
    await db.themeRating.upsert({
      where: { themeId_userId: { themeId, userId: user.id } },
      create: { themeId, userId: user.id, value },
      update: { value },
    });
    revalidatePath(`/theme/${theme.slug}`);
    revalidatePath("/dashboard/themes");
    return { ok: true };
  } catch {
    return { ok: false, error: "Could not save your rating." };
  }
}

export async function publishThemeToGithub(
  themeId: string,
  repoName?: string,
): Promise<ActionResult<{ repoUrl: string; commitUrl: string }>> {
  const user = await requireUser().catch(() => null);
  if (!user) return { ok: false, error: "Your session expired." };

  const limit = rateLimit(`theme-publish:${user.id}`, 5, 60_000);
  if (!limit.success) return { ok: false, error: "Too many publishes. Wait a minute." };

  try {
    const theme = await db.theme.findFirst({ where: { id: themeId, userId: user.id } });
    if (!theme) return { ok: false, error: "Theme not found." };

    const token = await getGithubToken(user.id);
    if (!token) return { ok: false, error: "GitHub is not connected." };

    const connection = await db.gitHubConnection.findUnique({ where: { userId: user.id } });
    const scopes = connection?.scopes.split(/[\s,]+/) ?? [];
    if (!scopes.includes("public_repo") && !scopes.includes("repo")) {
      return { ok: false, error: "Missing public_repo scope. Reconnect GitHub to publish." };
    }

    const parsed = parseThemeDocument(theme.document);
    if (!parsed.ok) return { ok: false, error: "This theme configuration is invalid." };

    const slug = (repoName?.trim() || `${slugifyTheme(theme.name)}-theme`)
      .toLowerCase()
      .replace(/[^a-z0-9-_.]/g, "-")
      .replace(/(^-|-$)/g, "")
      .slice(0, 70);
    if (slug.length < 2) return { ok: false, error: "Choose a valid repository name." };

    let repo = await getRepository(user.username, slug, token);
    if (!repo) {
      repo = await createUserRepository(token, {
        name: slug,
        description: `${theme.name} — a GitHub profile theme built with GitHub Skin Studio`,
      });
    }
    if (!repo) return { ok: false, error: "Could not create the repository." };

    const readme = [
      `# ${theme.name}`,
      "",
      theme.description ?? "A GitHub profile theme.",
      "",
      "```bash",
      "# Import in GitHub Skin Studio",
      "Theme Studio → Import → Upload theme.json",
      "```",
      "",
      "## Files",
      "",
      "- `theme.json` — theme configuration (schema 1.x)",
      `- Version: ${theme.version}`,
      `- License: ${parsed.theme.license}`,
      "",
      `Built with GitHub Skin Studio by @${user.username}.`,
      "",
    ].join("\n");
    const json = JSON.stringify(
      { ...parsed.theme, id: theme.slug, schemaVersion: THEME_SCHEMA_VERSION },
      null,
      2,
    );

    const [readmeSha, themeSha] = await Promise.all([
      getFileSha({ owner: user.username, repo: slug, path: "README.md", token, branch: repo.default_branch }),
      getFileSha({ owner: user.username, repo: slug, path: "theme.json", token, branch: repo.default_branch }),
    ]);

    await putFile({
      owner: user.username,
      repo: slug,
      path: "README.md",
      token,
      content: readme,
      message: `docs: describe ${theme.name} theme`,
      sha: readmeSha,
      branch: repo.default_branch,
    });
    const commit = await putFile({
      owner: user.username,
      repo: slug,
      path: "theme.json",
      token,
      content: json,
      message: `feat: publish ${theme.name} theme v${theme.version}`,
      sha: themeSha,
      branch: repo.default_branch,
    });

    revalidatePath("/dashboard/themes");
    return {
      ok: true,
      data: { repoUrl: repo.html_url, commitUrl: commit.commit.html_url },
    };
  } catch (error) {
    logger.error("theme.publish_failed", { error });
    return { ok: false, error: "Could not publish the theme to GitHub." };
  }
}
