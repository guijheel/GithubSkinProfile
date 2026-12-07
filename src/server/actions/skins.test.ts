import { beforeEach, describe, expect, it, vi } from "vitest";
import { defaultSkinConfig } from "@/lib/skin/schema";
import {
  deleteSkin,
  setActiveSkin,
  setSkinVisibility,
  updateSkin,
} from "@/server/actions/skins";

const { db, requireUser, revalidatePath } = vi.hoisted(() => ({
  db: {
    skin: {
      findFirst: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      updateMany: vi.fn(),
      deleteMany: vi.fn(),
      count: vi.fn(),
    },
    $transaction: vi.fn(),
  },
  requireUser: vi.fn(),
  revalidatePath: vi.fn(),
}));

vi.mock("@/lib/db", () => ({ db }));
vi.mock("@/lib/session", () => ({ requireUser }));
vi.mock("next/cache", () => ({ revalidatePath }));

const userA = { id: "user-a", username: "alice" };
const userB = { id: "user-b", username: "bob" };

beforeEach(() => {
  vi.clearAllMocks();
  requireUser.mockResolvedValue(userA);
  db.$transaction.mockResolvedValue([]);
});

describe("updateSkin", () => {
  it("rejects invalid input before touching the database", async () => {
    const result = await updateSkin({ id: "skin-1", name: "", description: "", config: {} });

    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.fieldErrors).toBeTruthy();
    expect(db.skin.findFirst).not.toHaveBeenCalled();
    expect(db.skin.update).not.toHaveBeenCalled();
  });

  it("cannot modify a skin owned by another user", async () => {
    // The query is scoped to the signed-in user, so B's skin is simply absent.
    db.skin.findFirst.mockResolvedValue(null);

    const result = await updateSkin({
      id: "skin-of-b",
      name: "Hijacked",
      description: "",
      config: defaultSkinConfig,
    });

    expect(result).toEqual({ ok: false, error: "Skin not found." });
    expect(db.skin.findFirst).toHaveBeenCalledWith({
      where: { id: "skin-of-b", userId: userA.id },
      select: { id: true },
    });
    expect(db.skin.update).not.toHaveBeenCalled();
  });

  it("updates the skin of the signed-in user", async () => {
    db.skin.findFirst.mockResolvedValue({ id: "skin-a" });
    db.skin.update.mockResolvedValue({});

    const result = await updateSkin({
      id: "skin-a",
      name: "Alice skin",
      description: "Hello",
      config: defaultSkinConfig,
    });

    expect(result).toEqual({ ok: true });
    expect(db.skin.update).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: "skin-a" } }),
    );
    expect(revalidatePath).toHaveBeenCalledWith("/dashboard");
  });

  it("never leaks another user's skin even when the session user is B", async () => {
    requireUser.mockResolvedValue(userB);
    db.skin.findFirst.mockResolvedValue(null);

    await updateSkin({
      id: "skin-of-a",
      name: "Bob was here",
      description: "",
      config: defaultSkinConfig,
    });

    expect(db.skin.findFirst).toHaveBeenCalledWith({
      where: { id: "skin-of-a", userId: userB.id },
      select: { id: true },
    });
    expect(db.skin.update).not.toHaveBeenCalled();
  });
});

describe("deleteSkin", () => {
  it("deletes with a userId filter and reports a miss", async () => {
    db.skin.deleteMany.mockResolvedValue({ count: 0 });

    const result = await deleteSkin("skin-of-b");

    expect(result).toEqual({ ok: false, error: "Skin not found." });
    expect(db.skin.deleteMany).toHaveBeenCalledWith({
      where: { id: "skin-of-b", userId: userA.id },
    });
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("deletes the caller's own skin", async () => {
    db.skin.deleteMany.mockResolvedValue({ count: 1 });
    const result = await deleteSkin("skin-a");
    expect(result).toEqual({ ok: true });
  });
});

describe("setActiveSkin / setSkinVisibility", () => {
  it("refuses to activate another user's skin", async () => {
    db.skin.findFirst.mockResolvedValue(null);
    const result = await setActiveSkin("skin-of-b");
    expect(result.ok).toBe(false);
    expect(db.$transaction).not.toHaveBeenCalled();
  });

  it("refuses to publish another user's skin", async () => {
    db.skin.findFirst.mockResolvedValue(null);
    const result = await setSkinVisibility("skin-of-b", true);
    expect(result.ok).toBe(false);
    expect(db.skin.update).not.toHaveBeenCalled();
  });
});

describe("authentication", () => {
  it("returns a session error instead of a database error", async () => {
    requireUser.mockRejectedValue(new Error("UNAUTHENTICATED"));

    const result = await updateSkin({
      id: "skin-a",
      name: "Name",
      description: "",
      config: defaultSkinConfig,
    });

    expect(result).toEqual({ ok: false, error: "Your session expired. Sign in again." });
    expect(db.skin.findFirst).not.toHaveBeenCalled();
  });
});
