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
