import { db } from "@/lib/db";
import { parseSkinConfig } from "@/lib/skin/schema";

export type SkinRecord = {
  id: string;
  name: string;
  description: string | null;
  templateId: string | null;
  config: ReturnType<typeof parseSkinConfig>;
  readme: string;
  isActive: boolean;
  isPublic: boolean;
  slug: string;
  installs: number;
  createdAt: Date;
  updatedAt: Date;
};

function toSkinRecord(skin: {
  id: string;
  name: string;
  description: string | null;
  templateId: string | null;
  configuration: unknown;
  readme: string;
  isActive: boolean;
  isPublic: boolean;
  slug: string;
  installs: number;
  createdAt: Date;
  updatedAt: Date;
}): SkinRecord {
  return {
    id: skin.id,
    name: skin.name,
    description: skin.description,
    templateId: skin.templateId,
    config: parseSkinConfig(skin.configuration),
    readme: skin.readme,
    isActive: skin.isActive,
    isPublic: skin.isPublic,
    slug: skin.slug,
    installs: skin.installs,
    createdAt: skin.createdAt,
    updatedAt: skin.updatedAt,
  };
}

export async function listSkins(userId: string): Promise<SkinRecord[]> {
  const skins = await db.skin.findMany({
    where: { userId },
    orderBy: [{ isActive: "desc" }, { updatedAt: "desc" }],
  });
  return skins.map(toSkinRecord);
}

export async function getSkin(userId: string, skinId: string): Promise<SkinRecord | null> {
  const skin = await db.skin.findFirst({ where: { id: skinId, userId } });
  return skin ? toSkinRecord(skin) : null;
}

export async function getActiveSkin(userId: string): Promise<SkinRecord | null> {
  const skin = await db.skin.findFirst({
    where: { userId, isActive: true },
    orderBy: { updatedAt: "desc" },
  });
  return skin ? toSkinRecord(skin) : null;
}

export async function getSkinVersions(userId: string, skinId: string) {
  return db.skinVersion.findMany({
    where: { skinId, userId },
    orderBy: { version: "desc" },
    take: 20,
  });
}

export async function getDeployments(userId: string, limit = 20) {
  return db.deployment.findMany({
    where: { userId },
    include: { skin: { select: { name: true } } },
    orderBy: { createdAt: "desc" },
    take: limit,
  });
}

export async function getDashboardData(userId: string) {
  const [skins, activeSkin, deployments, versions, user] = await Promise.all([
    listSkins(userId),
    getActiveSkin(userId),
    getDeployments(userId, 5),
    db.skinVersion.count({ where: { userId } }),
    db.user.findUnique({
      where: { id: userId },
      include: { connection: { select: { scopes: true, connectedAt: true } } },
    }),
  ]);

  return { skins, activeSkin, deployments, versions, user };
}

export type MarketplaceQuery = {
  q?: string;
  sort?: "recent" | "popular" | "installs";
  limit?: number;
};

export async function listPublicSkins(userId: string | null, query: MarketplaceQuery = {}) {
  const { q, sort = "recent", limit = 60 } = query;
  const skins = await db.skin.findMany({
    where: {
      isPublic: true,
      ...(q
        ? {
            OR: [
              { name: { contains: q, mode: "insensitive" } },
              { description: { contains: q, mode: "insensitive" } },
            ],
          }
        : {}),
    },
    include: {
      user: { select: { username: true, avatar: true } },
      likes: { select: { userId: true } },
      _count: { select: { likes: true } },
    },
    orderBy:
      sort === "popular"
        ? [{ likes: { _count: "desc" } }, { updatedAt: "desc" }]
        : sort === "installs"
          ? [{ installs: "desc" }, { updatedAt: "desc" }]
          : [{ updatedAt: "desc" }],
    take: limit,
  });

  return skins.map((skin) => ({
    id: skin.id,
    name: skin.name,
    description: skin.description,
    slug: skin.slug,
    installs: skin.installs,
    updatedAt: skin.updatedAt,
    config: parseSkinConfig(skin.configuration),
    author: skin.user,
    likes: skin._count.likes,
    likedByMe: userId ? skin.likes.some((like) => like.userId === userId) : false,
    isOwn: userId === skin.userId,
  }));
}

export async function getPublicSkinBySlug(slug: string, userId?: string | null) {
  const skin = await db.skin.findFirst({
    where: { slug, isPublic: true },
    include: {
      user: { select: { username: true, avatar: true } },
      _count: { select: { likes: true } },
    },
  });
  if (!skin) return null;
  return {
    id: skin.id,
    name: skin.name,
    description: skin.description,
    slug: skin.slug,
    installs: skin.installs,
    updatedAt: skin.updatedAt,
    config: parseSkinConfig(skin.configuration),
    author: skin.user,
    likes: skin._count.likes,
    isOwn: Boolean(userId && userId === skin.userId),
  };
}
