/**
 * Environment access. Secrets are only ever read on the server.
 */

export const env = {
  get appUrl() {
    return (process.env.APP_URL ?? "http://localhost:3000").replace(/\/$/, "");
  },
  get databaseUrl() {
    return process.env.DATABASE_URL ?? "";
  },
  get githubClientId() {
    return process.env.GITHUB_CLIENT_ID ?? "";
  },
  get githubClientSecret() {
    return process.env.GITHUB_CLIENT_SECRET ?? "";
  },
  get githubScopes() {
    return (process.env.GITHUB_OAUTH_SCOPES ?? "read:user user:email public_repo")
      .split(/[\s,]+/)
      .filter(Boolean);
  },
  get authSecret() {
    return process.env.AUTH_SECRET ?? "";
  },
  get tokenEncryptionKey() {
    return process.env.TOKEN_ENCRYPTION_KEY ?? "";
  },
  get isProduction() {
    return process.env.NODE_ENV === "production";
  },
};

export function assertServerConfig() {
  const missing: string[] = [];
  if (!env.githubClientId) missing.push("GITHUB_CLIENT_ID");
  if (!env.githubClientSecret) missing.push("GITHUB_CLIENT_SECRET");
  if (!env.authSecret) missing.push("AUTH_SECRET");
  if (!env.tokenEncryptionKey) missing.push("TOKEN_ENCRYPTION_KEY");
  if (!env.databaseUrl) missing.push("DATABASE_URL");
  return missing;
}

export function oauthCallbackUrl() {
  return `${env.appUrl}/api/auth/github/callback`;
}

/**
 * Base URL of the GitHub REST API.
 *
 * `GITHUB_API_BASE_URL` is honored only when `E2E_STUB=1`, so a variable left in
 * a deployed environment can never redirect authenticated GitHub calls (and the
 * access token that travels with them) to another host. `deploy:check` rejects
 * both variables.
 */
export function githubApiBaseUrl() {
  if (process.env.E2E_STUB === "1") {
    const stub = process.env.GITHUB_API_BASE_URL?.trim();
    if (stub) return stub.replace(/\/$/, "");
  }
  return "https://api.github.com";
}
