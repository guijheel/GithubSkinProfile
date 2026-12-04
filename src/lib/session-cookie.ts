/** Shared between the edge middleware and the Node session helpers. */
export const SESSION_COOKIE = "gss_session";

/** 32 random bytes encoded as base64url. Rejects junk before a database lookup. */
export function isSessionToken(value: string | undefined): value is string {
  return Boolean(value && /^[A-Za-z0-9_-]{43}$/.test(value));
}
