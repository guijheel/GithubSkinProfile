import { beforeEach, describe, expect, it, vi } from "vitest";
import { defaultSkinConfig } from "@/lib/skin/schema";
import {
  listSkinSnapshots,
  restoreSkinSnapshot,
  saveSkinSnapshot,
} from "@/server/actions/skins";

const { db, requireUser, revalidatePath } = vi.hoisted(() => ({
  db: {
    skin: { findFirst: vi.fn(), update: vi.fn() },
    user: { findUnique: vi.fn() },
    skinVersion: { findFirst: vi.fn(), findMany: vi.fn(), create: vi.fn() },
  },
  requireUser: vi.fn(),
  revalidatePath: vi.fn(),
}));

vi.mock("@/lib/db", () => ({ db }));
vi.mock("@/lib/session", () => ({ requireUser }));
vi.mock("next/cache", () => ({ revalidatePath }));
vi.mock("@/lib/logger", () => ({
  logger: { error: vi.fn(), warn: vi.fn(), info: vi.fn(), debug: vi.fn() },
}));

const user = { id: "user-a", username: "alice" };
const account = {
  username: "alice",
  name: "Alice",
  avatar: "",
  bio: "",
  location: "",
  blog: "",
  email: "",
};

beforeEach(() => {
  vi.clearAllMocks();
  requireUser.mockResolvedValue(user);
  db.user.findUnique.mockResolvedValue(account);
  db.skin.findFirst.mockResolvedValue({ id: "skin-1", configuration: defaultSkinConfig });
});

describe("saveSkinSnapshot", () => {
  it("stores the next version with the rendered README", async () => {
    db.skinVersion.findFirst.mockResolvedValue({ version: 4 });
    db.skinVersion.create.mockResolvedValue({});

    const result = await saveSkinSnapshot({ id: "skin-1", message: "Before redesign" });

    expect(result).toEqual({ ok: true, data: { version: 5 } });
    const data = db.skinVersion.create.mock.calls[0]?.[0]?.data;
    expect(data).toMatchObject({ skinId: "skin-1", userId: "user-a", version: 5, message: "Before redesign" });
    expect(data.content).toContain("Hi, I'm");
    expect(data.config).toBeTruthy();
  });

  it("refuses a skin the user does not own", async () => {
    db.skin.findFirst.mockResolvedValue(null);

    const result = await saveSkinSnapshot({ id: "skin-1" });

    expect(result.ok).toBe(false);
    expect(db.skinVersion.create).not.toHaveBeenCalled();
  });

  it("rejects invalid input before any query", async () => {
    const result = await saveSkinSnapshot({ id: "" });

    expect(result.ok).toBe(false);
    expect(db.skin.findFirst).not.toHaveBeenCalled();
  });
});

describe("listSkinSnapshots", () => {
  it("returns serializable rows scoped to the user", async () => {
    db.skinVersion.findMany.mockResolvedValue([
      { id: "v2", version: 2, message: null, createdAt: new Date("2026-01-02T10:00:00Z") },
    ]);

    const result = await listSkinSnapshots("skin-1");

    expect(result.ok).toBe(true);
    if (result.ok) expect(result.data).toEqual([
      { id: "v2", version: 2, message: null, createdAt: "2026-01-02T10:00:00.000Z" },
    ]);
    expect(db.skinVersion.findMany.mock.calls[0]?.[0]?.where).toMatchObject({
      skinId: "skin-1",
      userId: "user-a",
    });
  });
});

describe("restoreSkinSnapshot", () => {
  it("writes the snapshot configuration back to the skin", async () => {
    db.skinVersion.findFirst.mockResolvedValue({
      skinId: "skin-1",
      config: { ...defaultSkinConfig, customMarkdown: "restored" },
    });

    const result = await restoreSkinSnapshot("v1");

    expect(result.ok).toBe(true);
    if (result.ok) expect(result.data?.config.customMarkdown).toBe("restored");
    const data = db.skin.update.mock.calls[0]?.[0]?.data;
    expect(data.configuration.customMarkdown).toBe("restored");
    expect(data.colors).toMatchObject({ accent: expect.any(String) });
  });

  it("refuses a snapshot from another account", async () => {
    db.skinVersion.findFirst.mockResolvedValue(null);

    const result = await restoreSkinSnapshot("v1");

    expect(result.ok).toBe(false);
    expect(db.skin.update).not.toHaveBeenCalled();
  });
});
