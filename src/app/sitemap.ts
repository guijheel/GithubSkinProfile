import type { MetadataRoute } from "next";
import { db } from "@/lib/db";
import { getSiteUrl } from "@/lib/seo";

export const revalidate = 3600;

/**
 * Public, indexable pages only. Private skins/themes never enter the sitemap,
 * and neither does /login (it is explicitly noindex).
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = getSiteUrl();
  const entries: MetadataRoute.Sitemap = [
    {
      url: `${base}/`,
      changeFrequency: "weekly",
      priority: 1,
    },
    {
      url: `${base}/docs`,
      changeFrequency: "monthly",
      priority: 0.6,
    },
  ];

  try {
    const [skins, themes] = await Promise.all([
      db.skin.findMany({
        where: { isPublic: true },
        select: { slug: true, updatedAt: true },
      }),
      db.theme.findMany({
        where: { isPublic: true },
        select: { slug: true, updatedAt: true },
      }),
    ]);

    for (const skin of skins) {
      entries.push({
        url: `${base}/s/${encodeURIComponent(skin.slug)}`,
        lastModified: skin.updatedAt,
        changeFrequency: "monthly",
        priority: 0.5,
      });
    }

    for (const theme of themes) {
      entries.push({
        url: `${base}/theme/${encodeURIComponent(theme.slug)}`,
        lastModified: theme.updatedAt,
        changeFrequency: "monthly",
        priority: 0.5,
      });
    }
  } catch {
    // A database outage must not take the sitemap down: the two static public
    // pages are still valid, and the next revalidation will add dynamic pages.
  }

  const seen = new Set<string>();
  return entries.filter((entry) => {
    if (seen.has(entry.url)) return false;
    seen.add(entry.url);
    return true;
  });
}
