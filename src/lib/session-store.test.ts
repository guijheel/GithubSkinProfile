import { beforeEach, describe, expect, it, vi } from "vitest";
import { createSessionRecord, SESSION_TTL_MS } from "@/lib/session-store";

const { create } = vi.hoisted(() => ({ create: vi.fn() }));

vi.mock("@/lib/db", () => ({
  db: { session: { create } },
}));

beforeEach(() => {
  create.mockReset();
  create.mockResolvedValue({});
});

describe("createSessionRecord", () => {
  it("persists an opaque 32-byte token with a 30-day expiry", async () => {
    const before = Date.now();
    const record = await createSessionRecord("user_1");

    // 32 random bytes, base64url encoded: the format the middleware accepts.
    expect(record.token).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(record.expiresAt.getTime()).toBeGreaterThanOrEqual(before + SESSION_TTL_MS - 1000);
    expect(record.expiresAt.getTime()).toBeLessThanOrEqual(Date.now() + SESSION_TTL_MS);

    expect(create).toHaveBeenCalledTimes(1);
    expect(create).toHaveBeenCalledWith({
      data: { token: record.token, userId: "user_1", expiresAt: record.expiresAt },
    });
  });

  it("never reuses a token", async () => {
    const first = await createSessionRecord("user_1");
    const second = await createSessionRecord("user_1");
    expect(first.token).not.toBe(second.token);
  });
});
