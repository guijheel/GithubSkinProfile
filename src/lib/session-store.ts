import { db } from "@/lib/db";
import { randomToken } from "@/lib/crypto";

/** 30 days, matching the cookie lifetime set by `createSession`. */
export const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 30;

export type SessionRecord = {
  token: string;
  expiresAt: Date;
};

/**
 * Persists a session row and returns the opaque token that goes into the cookie.
 *
 * Kept apart from `createSession` (which needs `next/headers`) so the Playwright
 * setup can create a real session with the same token format instead of
 * duplicating the logic.
 */
export async function createSessionRecord(userId: string): Promise<SessionRecord> {
  const token = randomToken(32);
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);
  await db.session.create({ data: { token, userId, expiresAt } });
  return { token, expiresAt };
}
