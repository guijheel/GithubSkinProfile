import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { coerceThemeDocument, type ThemeDocument } from "@/lib/themes/schema";

export type ThemeRecord = {
  id: string;
  name: string;
  description: string | null;
  category: string;
  tags: string[];
  slug: string;
  theme: ThemeDocument;
  version: string;
  isPublic: boolean;
  isDefault: boolean;
  isFavorite: boolean;
  installs: number;
  downloads: number;
  source: string | null;
  createdAt: Date;
  updatedAt: Date;
};

type ThemeRow = {
  id: string;
  name: string;
  description: string | null;
  category: string;
  tags: string[];
  slug: string;
  document: Prisma.JsonValue;
  version: string;
  isPublic: boolean;
  isDefault: boolean;
  isFavorite: boolean;
  installs: number;
  downloads: number;
  source: string | null;
  createdAt: Date;
  updatedAt: Date;
};

export function toThemeRecord(row: ThemeRow): ThemeRecord {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    category: row.category,
    tags: row.tags,
    slug: row.slug,
    theme: coerceThemeDocument(row.document),
    version: row.version,
    isPublic: row.isPublic,
    isDefault: row.isDefault,
    isFavorite: row.isFavorite,
    installs: row.installs,
    downloads: row.downloads,
    source: row.source,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

export async function listUserThemes(userId: string): Promise<ThemeRecord[]> {
  const rows = await db.theme.findMany({
    where: { userId },
    orderBy: [{ isDefault: "desc" }, { updatedAt: "desc" }],
  });
  return rows.map(toThemeRecord);
}

export async function getThemeForUser(userId: string, themeId: string) {
  const row = await db.theme.findFirst({ where: { id: themeId, userId } });
  return row ? toThemeRecord(row) : null;
}

export async function getThemeVersions(userId: string, themeId: string) {
  return db.themeVersion.findMany({
    where: { themeId, userId },
    orderBy: { createdAt: "desc" },
    take: 30,
  });
}

export type PublicTheme = {
  id: string;
  name: string;
  description: string | null;
  category: string;
  tags: string[];
  slug: string;
  theme: ThemeDocument;
  version: string;
  installs: number;
  downloads: number;
  likes: number;
  rating: number;
  ratingCount: number;
  likedByMe: boolean;
  myRating: number | null;
  isOwn: boolean;
  updatedAt: Date;
  author: { username: string; avatar: string | null };
};

export async function listPublicThemes(
  viewerId: string | null,
  options: { q?: string; category?: string; sort?: string; limit?: number } = {},
): Promise<PublicTheme[]> {
  const { q, category, sort = "recent", limit = 60 } = options;

  const rows = await db.theme.findMany({
    where: {
      isPublic: true,
      ...(category && category !== "all" ? { category } : {}),
      ...(q
        ? {
            OR: [
              { name: { contains: q, mode: "insensitive" } },
              { description: { contains: q, mode: "insensitive" } },
              { tags: { has: q.toLowerCase() } },
            ],
          }
        : {}),
    },
    include: {
      user: { select: { username: true, avatar: true } },
      likes: { select: { userId: true } },
      ratings: { select: { userId: true, value: true } },
    },
    orderBy: { updatedAt: "desc" },
    take: 120,
  });

  const mapped: PublicTheme[] = rows.map((row) => {
    const values = row.ratings.map((rating) => rating.value);
    const rating = values.length
      ? values.reduce((total, value) => total + value, 0) / values.length
      : 0;
    return {
      id: row.id,
      name: row.name,
      description: row.description,
      category: row.category,
      tags: row.tags,
      slug: row.slug,
      theme: coerceThemeDocument(row.document),
      version: row.version,
      installs: row.installs,
      downloads: row.downloads,
      likes: row.likes.length,
      rating: Math.round(rating * 10) / 10,
      ratingCount: values.length,
      likedByMe: viewerId ? row.likes.some((like) => like.userId === viewerId) : false,
      myRating: viewerId
        ? (row.ratings.find((entry) => entry.userId === viewerId)?.value ?? null)
        : null,
      isOwn: viewerId === row.userId,
      updatedAt: row.updatedAt,
      author: row.user,
    };
  });

  const sorted = [...mapped];
  if (sort === "popular") sorted.sort((a, b) => b.likes - a.likes || b.installs - a.installs);
  else if (sort === "downloads") sorted.sort((a, b) => b.downloads - a.downloads);
  else if (sort === "rating") sorted.sort((a, b) => b.rating - a.rating || b.ratingCount - a.ratingCount);
  else sorted.sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime());

  return sorted.slice(0, limit);
}

export async function getPublicTheme(slug: string, viewerId?: string | null) {
  const row = await db.theme.findFirst({
    where: { slug, isPublic: true },
    include: {
      user: { select: { username: true, avatar: true } },
      likes: { select: { userId: true } },
      ratings: { select: { userId: true, value: true } },
      _count: { select: { versions: true } },
    },
  });
  if (!row) return null;

  const values = row.ratings.map((rating) => rating.value);
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    category: row.category,
    tags: row.tags,
    slug: row.slug,
    theme: coerceThemeDocument(row.document),
    version: row.version,
    installs: row.installs,
    downloads: row.downloads,
    likes: row.likes.length,
    rating: values.length
      ? Math.round((values.reduce((total, value) => total + value, 0) / values.length) * 10) / 10
      : 0,
    ratingCount: values.length,
    likedByMe: viewerId ? row.likes.some((like) => like.userId === viewerId) : false,
    myRating: viewerId
      ? (row.ratings.find((entry) => entry.userId === viewerId)?.value ?? null)
      : null,
    isOwn: viewerId === row.userId,
    versionCount: row._count.versions,
    updatedAt: row.updatedAt,
    createdAt: row.createdAt,
    author: row.user,
  };
}

export async function getThemeById(themeId: string) {
  const row = await db.theme.findUnique({
    where: { id: themeId },
    include: { user: { select: { username: true, avatar: true } } },
  });
  if (!row) return null;
  return { ...toThemeRecord(row), author: row.user };
}
