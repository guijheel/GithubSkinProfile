import { beforeEach, describe, expect, it, vi } from "vitest";

const findMany = vi.hoisted(() => ({
  skin: vi.fn(),
  theme: vi.fn(),
}));

vi.mock("@/lib/db", () => ({
  db: {
    skin: { findMany: findMany.skin },
    theme: { findMany: findMany.theme },
  },
}));

import sitemap from "@/app/sitemap";

describe("sitemap", () => {
  beforeEach(() => {
    process.env.APP_URL = "https://gitskin.example";
    findMany.skin.mockReset();
    findMany.theme.mockReset();
    findMany.skin.mockResolvedValue([]);
    findMany.theme.mockResolvedValue([]);
  });

  it("contains only indexable static pages when nothing is public", async () => {
    const entries = await sitemap();
    expect(entries.map((entry) => entry.url)).toEqual([
      "https://gitskin.example/",
      "https://gitskin.example/docs",
    ]);
    expect(entries.some((entry) => entry.url.endsWith("/login"))).toBe(false);
    expect(findMany.skin).toHaveBeenCalledWith({
      where: { isPublic: true },
      select: { slug: true, updatedAt: true },
    });
  });

  it("adds public skins and themes with encoded slugs and real dates", async () => {
    const updatedAt = new Date("2026-11-02T10:00:00.000Z");
    findMany.skin.mockResolvedValue([{ slug: "my skin", updatedAt }]);
    findMany.theme.mockResolvedValue([{ slug: "midnight", updatedAt }]);

    const entries = await sitemap();
    expect(entries).toContainEqual({
      url: "https://gitskin.example/s/my%20skin",
      lastModified: updatedAt,
      changeFrequency: "monthly",
      priority: 0.5,
    });
    expect(entries).toContainEqual({
      url: "https://gitskin.example/theme/midnight",
      lastModified: updatedAt,
      changeFrequency: "monthly",
      priority: 0.5,
    });
  });

  it("keeps serving static pages when the database fails", async () => {
    findMany.skin.mockRejectedValue(new Error("offline"));
    findMany.theme.mockRejectedValue(new Error("offline"));

    const entries = await sitemap();
    expect(entries.map((entry) => entry.url)).toEqual([
      "https://gitskin.example/",
      "https://gitskin.example/docs",
    ]);
  });
});
