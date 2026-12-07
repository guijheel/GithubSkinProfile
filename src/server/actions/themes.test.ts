import { beforeEach, describe, expect, it, vi } from "vitest";
import { BUILTIN_THEMES } from "@/lib/themes/builtin";
import {
  applyTheme,
  deleteTheme,
  rateTheme,
  restoreThemeVersion,
  saveTheme,
} from "@/server/actions/themes";

const { db, requireUser } = vi.hoisted(() => ({
  db: {
    theme: { findFirst: vi.fn(), update: vi.fn(), deleteMany: vi.fn() },
    themeVersion: { findFirst: vi.fn(), create: vi.fn() },
    themeRating: { upsert: vi.fn() },
    skin: { findFirst: vi.fn(), update: vi.fn() },
  },
  requireUser: vi.fn(),
}));

vi.mock("@/lib/db", () => ({ db }));
vi.mock("@/lib/session", () => ({ requireUser }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

const userA = { id: "user-a", username: "alice" };

beforeEach(() => {
  vi.clearAllMocks();
  requireUser.mockResolvedValue(userA);
});

describe("saveTheme", () => {
  it("rejects a payload without an id before reading the database", async () => {
    const result = await saveTheme({ document: {} });
    expect(result).toEqual({ ok: false, error: "Invalid save request." });
    expect(db.theme.findFirst).not.toHaveBeenCalled();
  });

  it("cannot save another user's theme", async () => {
    db.theme.findFirst.mockResolvedValue(null);

    const result = await saveTheme({ id: "theme-of-b", document: {}, createVersion: false });

    expect(result).toEqual({ ok: false, error: "Theme not found." });
    expect(db.theme.findFirst).toHaveBeenCalledWith({
      where: { id: "theme-of-b", userId: userA.id },
    });
    expect(db.theme.update).not.toHaveBeenCalled();
    expect(db.themeVersion.create).not.toHaveBeenCalled();
  });
});

describe("deleteTheme", () => {
  it("scopes the delete to the signed-in user", async () => {
    db.theme.deleteMany.mockResolvedValue({ count: 0 });

    const result = await deleteTheme("theme-of-b");

    expect(result).toEqual({ ok: false, error: "Theme not found." });
    expect(db.theme.deleteMany).toHaveBeenCalledWith({
      where: { id: "theme-of-b", userId: userA.id },
    });
  });
});

describe("restoreThemeVersion", () => {
  it("cannot restore another user's version", async () => {
    db.themeVersion.findFirst.mockResolvedValue(null);

    const result = await restoreThemeVersion("version-of-b");

    expect(result).toEqual({ ok: false, error: "Version not found." });
    expect(db.themeVersion.findFirst).toHaveBeenCalledWith({
      where: { id: "version-of-b", userId: userA.id },
      include: { theme: true },
    });
    expect(db.theme.update).not.toHaveBeenCalled();
  });
});

describe("applyTheme", () => {
  it("rejects a request without a source", async () => {
    const result = await applyTheme({});
    expect(result).toEqual({ ok: false, error: "Invalid apply request." });
  });

  it("cannot apply a theme to another user's skin", async () => {
    const builtin = BUILTIN_THEMES[0];
    if (!builtin) throw new Error("expected builtin themes");
    db.skin.findFirst.mockResolvedValue(null);

    const result = await applyTheme({ source: `builtin:${builtin.slug}`, skinId: "skin-of-b" });

    expect(result).toEqual({ ok: false, error: "Skin not found." });
    expect(db.skin.findFirst).toHaveBeenCalledWith({
      where: { id: "skin-of-b", userId: userA.id },
    });
    expect(db.skin.update).not.toHaveBeenCalled();
  });
});

describe("rateTheme", () => {
  it.each([0, 6, 1.5])("rejects the out-of-range value %s", async (value) => {
    const result = await rateTheme("theme-1", value);
    expect(result).toEqual({ ok: false, error: "Ratings must be between 1 and 5." });
    expect(db.theme.findFirst).not.toHaveBeenCalled();
  });

  it("only rates themes that are public", async () => {
    db.theme.findFirst.mockResolvedValue(null);

    const result = await rateTheme("private-theme", 4);

    expect(result).toEqual({ ok: false, error: "Theme not found." });
    expect(db.theme.findFirst).toHaveBeenCalledWith({
      where: { id: "private-theme", isPublic: true },
    });
    expect(db.themeRating.upsert).not.toHaveBeenCalled();
  });
});
