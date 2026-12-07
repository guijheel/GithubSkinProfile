"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { logger } from "@/lib/logger";
import { defaultSkinConfig, parseSkinConfig, skinConfigSchema } from "@/lib/skin/schema";
import { renderReadme } from "@/lib/skin/render";
import { getTemplate } from "@/lib/skin/templates";
import { randomToken } from "@/lib/crypto";
import type { Prisma } from "@/generated/prisma/client";

export type ActionResult<T = undefined> =
  | { ok: true; data?: T }
  | { ok: false; error: string; fieldErrors?: Record<string, string[]> };

const createSkinSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(80),
  description: z.string().trim().max(300).optional(),
  templateId: z.string().trim().max(80).optional(),
});

function slugify(input: string) {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 40);
}

export async function createSkin(input: unknown): Promise<ActionResult<{ id: string }>> {
  try {
    const user = await requireUser();
    const parsed = createSkinSchema.safeParse(input);
    if (!parsed.success) {
      return { ok: false, error: "Invalid skin details.", fieldErrors: parsed.error.flatten().fieldErrors };
    }

    const template = parsed.data.templateId ? getTemplate(parsed.data.templateId) : undefined;
    const config = template ? template.config : defaultSkinConfig;
    const skinCount = await db.skin.count({ where: { userId: user.id } });

    const skin = await db.skin.create({
      data: {
        userId: user.id,
        name: parsed.data.name,
        description: parsed.data.description ?? template?.description ?? null,
        templateId: template?.id ?? null,
        colors: config.theme as unknown as Prisma.InputJsonValue,
        configuration: config as unknown as Prisma.InputJsonValue,
        isActive: skinCount === 0,
        slug: `${slugify(parsed.data.name) || "skin"}-${randomToken(5).slice(0, 8)}`,
      },
    });

    revalidatePath("/dashboard");
    revalidatePath("/dashboard/skins");
    return { ok: true, data: { id: skin.id } };
  } catch (error) {
    if (error instanceof Error && error.message === "UNAUTHENTICATED") {
      return { ok: false, error: "Your session expired. Sign in again." };
    }
    logger.error("skin.create_failed", { error });
    return { ok: false, error: "Could not create the skin." };
  }
}

const updateSkinSchema = z.object({
  id: z.string().min(1),
  name: z.string().trim().min(1).max(80),
  description: z.string().trim().max(300),
  config: skinConfigSchema,
});

export async function updateSkin(input: unknown): Promise<ActionResult> {
  try {
    const user = await requireUser();
    const parsed = updateSkinSchema.safeParse(input);
    if (!parsed.success) {
      return { ok: false, error: "Some fields are invalid.", fieldErrors: parsed.error.flatten().fieldErrors };
    }

    const existing = await db.skin.findFirst({
      where: { id: parsed.data.id, userId: user.id },
      select: { id: true },
    });
    if (!existing) return { ok: false, error: "Skin not found." };

    const config = parseSkinConfig(parsed.data.config);
    await db.skin.update({
      where: { id: existing.id },
      data: {
        name: parsed.data.name,
        description: parsed.data.description,
        configuration: config as unknown as Prisma.InputJsonValue,
        colors: config.theme as unknown as Prisma.InputJsonValue,
      },
    });

    revalidatePath("/dashboard");
    revalidatePath("/dashboard/skins");
    revalidatePath(`/dashboard/editor/${existing.id}`);
    return { ok: true };
  } catch (error) {
    if (error instanceof Error && error.message === "UNAUTHENTICATED") {
      return { ok: false, error: "Your session expired. Sign in again." };
    }
    logger.error("skin.update_failed", { error });
    return { ok: false, error: "Could not save the skin." };
  }
}

export async function setActiveSkin(skinId: string): Promise<ActionResult> {
  try {
    const user = await requireUser();
    const skin = await db.skin.findFirst({ where: { id: skinId, userId: user.id } });
    if (!skin) return { ok: false, error: "Skin not found." };

    await db.$transaction([
      db.skin.updateMany({ where: { userId: user.id }, data: { isActive: false } }),
      db.skin.update({ where: { id: skin.id }, data: { isActive: true } }),
    ]);

    revalidatePath("/dashboard");
    revalidatePath("/dashboard/skins");
    return { ok: true };
  } catch (error) {
    if (error instanceof Error && error.message === "UNAUTHENTICATED") {
      return { ok: false, error: "Your session expired. Sign in again." };
    }
    return { ok: false, error: "Could not activate the skin." };
  }
}

export async function duplicateSkin(skinId: string): Promise<ActionResult<{ id: string }>> {
  try {
    const user = await requireUser();
    const skin = await db.skin.findFirst({ where: { id: skinId, userId: user.id } });
    if (!skin) return { ok: false, error: "Skin not found." };

    const copy = await db.skin.create({
      data: {
        userId: user.id,
        name: `${skin.name} copy`.slice(0, 80),
        description: skin.description,
        templateId: skin.templateId,
        colors: skin.colors as Prisma.InputJsonValue,
        configuration: skin.configuration as Prisma.InputJsonValue,
        slug: `${slugify(skin.name)}-copy-${randomToken(4).slice(0, 8)}`,
      },
    });
    revalidatePath("/dashboard/skins");
    return { ok: true, data: { id: copy.id } };
  } catch {
    return { ok: false, error: "Could not duplicate the skin." };
  }
}

export async function deleteSkin(skinId: string): Promise<ActionResult> {
  try {
    const user = await requireUser();
    const result = await db.skin.deleteMany({ where: { id: skinId, userId: user.id } });
    if (result.count === 0) return { ok: false, error: "Skin not found." };
    revalidatePath("/dashboard");
    revalidatePath("/dashboard/skins");
    return { ok: true };
  } catch {
    return { ok: false, error: "Could not delete the skin." };
  }
}

export async function setSkinVisibility(
  skinId: string,
  isPublic: boolean,
): Promise<ActionResult> {
  try {
    const user = await requireUser();
    const skin = await db.skin.findFirst({ where: { id: skinId, userId: user.id } });
    if (!skin) return { ok: false, error: "Skin not found." };
    await db.skin.update({ where: { id: skin.id }, data: { isPublic } });
    revalidatePath("/dashboard/skins");
    revalidatePath("/dashboard/marketplace");
    return { ok: true };
  } catch {
    return { ok: false, error: "Could not update sharing." };
  }
}

export async function toggleSkinLike(skinId: string): Promise<ActionResult<{ liked: boolean }>> {
  try {
    const user = await requireUser();
    const skin = await db.skin.findFirst({ where: { id: skinId, isPublic: true } });
    if (!skin) return { ok: false, error: "Skin not found in the marketplace." };

    const existing = await db.skinLike.findUnique({
      where: { skinId_userId: { skinId, userId: user.id } },
    });
    if (existing) {
      await db.skinLike.delete({ where: { id: existing.id } });
      return { ok: true, data: { liked: false } };
    }
    await db.skinLike.create({ data: { skinId, userId: user.id } });
    return { ok: true, data: { liked: true } };
  } catch {
    return { ok: false, error: "Could not update your like." };
  }
}

const widgetIdSchema = z.enum([
  "stats",
  "languages",
  "streak",
  "trophies",
  "activity",
  "visitors",
  "socialBadges",
]);

export async function setWidgetEnabled(
  skinId: string,
  widgetId: string,
  enabled: boolean,
): Promise<ActionResult> {
  try {
    const user = await requireUser();
    const parsedWidget = widgetIdSchema.safeParse(widgetId);
    if (!parsedWidget.success) return { ok: false, error: "Unknown widget." };

    const skin = await db.skin.findFirst({ where: { id: skinId, userId: user.id } });
    if (!skin) return { ok: false, error: "Skin not found." };

    const config = parseSkinConfig(skin.configuration);
    const next = {
      ...config,
      widgets: {
        ...config.widgets,
        [parsedWidget.data]: {
          ...(config.widgets[parsedWidget.data] as Record<string, unknown>),
          enabled,
        },
      } as typeof config.widgets,
    };

    await db.skin.update({
      where: { id: skin.id },
      data: {
        configuration: next as unknown as Prisma.InputJsonValue,
        colors: next.theme as unknown as Prisma.InputJsonValue,
      },
    });

    revalidatePath("/dashboard/widgets");
    revalidatePath("/dashboard");
    revalidatePath(`/dashboard/editor/${skin.id}`);
    return { ok: true };
  } catch {
    return { ok: false, error: "Could not update the widget." };
  }
}

export async function installSkin(skinId: string): Promise<ActionResult<{ id: string }>> {
  try {
    const user = await requireUser();
    const skin = await db.skin.findFirst({ where: { id: skinId, isPublic: true } });
    if (!skin) return { ok: false, error: "Skin not found in the marketplace." };
    if (skin.userId === user.id) return { ok: false, error: "This skin is already yours." };

    const copy = await db.skin.create({
      data: {
        userId: user.id,
        name: `${skin.name}`.slice(0, 80),
        description: skin.description,
        templateId: skin.templateId,
        colors: skin.colors as Prisma.InputJsonValue,
        configuration: skin.configuration as Prisma.InputJsonValue,
        slug: `${slugify(skin.name)}-${randomToken(5).slice(0, 8)}`,
      },
    });
    await db.skin.update({ where: { id: skin.id }, data: { installs: { increment: 1 } } });

    revalidatePath("/dashboard/skins");
    revalidatePath("/dashboard/marketplace");
    return { ok: true, data: { id: copy.id } };
  } catch {
    return { ok: false, error: "Could not install the skin." };
  }
}

const snapshotSchema = z.object({
  id: z.string().trim().min(1),
  message: z.string().trim().max(120).optional(),
});

/**
 * Stores the current configuration (and the README it renders) as a restorable
 * version. Snapshots are content versions: publishing to GitHub keeps its own
 * deployment history.
 */
export async function saveSkinSnapshot(
  input: unknown,
): Promise<ActionResult<{ version: number }>> {
  try {
    const user = await requireUser();
    const parsed = snapshotSchema.safeParse(input);
    if (!parsed.success) return { ok: false, error: "Invalid snapshot request." };

    const skin = await db.skin.findFirst({
      where: { id: parsed.data.id, userId: user.id },
      select: { id: true, configuration: true },
    });
    if (!skin) return { ok: false, error: "Skin not found." };

    const account = await db.user.findUnique({
      where: { id: user.id },
      select: {
        username: true,
        name: true,
        avatar: true,
        bio: true,
        location: true,
        blog: true,
        email: true,
      },
    });
    if (!account) return { ok: false, error: "Skin not found." };

    const config = parseSkinConfig(skin.configuration);
    const last = await db.skinVersion.findFirst({
      where: { skinId: skin.id },
      orderBy: { version: "desc" },
      select: { version: true },
    });

    const version = (last?.version ?? 0) + 1;
    await db.skinVersion.create({
      data: {
        skinId: skin.id,
        userId: user.id,
        version,
        content: renderReadme(config, account),
        config: config as unknown as Prisma.InputJsonValue,
        message: parsed.data.message || null,
      },
    });

    revalidatePath(`/dashboard/editor/${skin.id}`);
    return { ok: true, data: { version } };
  } catch (error) {
    logger.error("skin.snapshot_failed", { error });
    return { ok: false, error: "Could not save this version." };
  }
}

export async function listSkinSnapshots(skinId: string): Promise<
  ActionResult<{ id: string; version: number; message: string | null; createdAt: string }[]>
> {
  try {
    const user = await requireUser();
    const rows = await db.skinVersion.findMany({
      where: { skinId, userId: user.id },
      orderBy: { version: "desc" },
      take: 20,
      select: { id: true, version: true, message: true, createdAt: true },
    });
    return {
      ok: true,
      data: rows.map((row) => ({
        id: row.id,
        version: row.version,
        message: row.message,
        createdAt: row.createdAt.toISOString(),
      })),
    };
  } catch {
    return { ok: false, error: "Could not load the version history." };
  }
}

/** Restores a snapshot's content into the skin (identity, blocks, theme). */
export async function restoreSkinSnapshot(
  versionId: string,
): Promise<ActionResult<{ config: ReturnType<typeof parseSkinConfig> }>> {
  try {
    const user = await requireUser();
    const snapshot = await db.skinVersion.findFirst({
      where: { id: versionId, userId: user.id },
      select: { skinId: true, config: true },
    });
    if (!snapshot?.config) return { ok: false, error: "Version not found." };

    const skin = await db.skin.findFirst({
      where: { id: snapshot.skinId, userId: user.id },
      select: { id: true },
    });
    if (!skin) return { ok: false, error: "Version not found." };

    const config = parseSkinConfig(snapshot.config);
    await db.skin.update({
      where: { id: skin.id },
      data: {
        configuration: config as unknown as Prisma.InputJsonValue,
        colors: config.theme as unknown as Prisma.InputJsonValue,
      },
    });

    revalidatePath(`/dashboard/editor/${skin.id}`);
    return { ok: true, data: { config } };
  } catch (error) {
    logger.error("skin.restore_snapshot_failed", { error });
    return { ok: false, error: "Could not restore this version." };
  }
}
