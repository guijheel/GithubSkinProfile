#!/usr/bin/env node
/**
 * Vercel production readiness check.
 *
 * Reads `.env` when present (values are never printed), then validates the
 * variables that a production deployment needs: canonical URL, database,
 * OAuth, secrets and public-prefix safety. It does not deploy anything.
 *
 * Usage: npm run deploy:check
 */

import fs from "node:fs";
import { execSync } from "node:child_process";

try {
  if (typeof process.loadEnvFile === "function" && fs.existsSync(".env")) {
    process.loadEnvFile(".env");
  }
} catch {
  // A malformed .env is reported by the checks below.
}

const results = [];
const add = (level, message) => results.push({ level, message });

function value(name) {
  const raw = process.env[name];
  return raw && raw.trim().length > 0 ? raw.trim() : "";
}

/* ------------------------------- APP_URL -------------------------------- */
const appUrl = value("APP_URL");
if (!appUrl) {
  add("error", "APP_URL is missing. Set it to the canonical https URL of the custom domain.");
} else {
  try {
    const url = new URL(appUrl);
    if (url.protocol !== "https:") add("error", "APP_URL must use https://.");
    if (["localhost", "127.0.0.1", "0.0.0.0"].includes(url.hostname)) {
      add("error", "APP_URL still points to localhost.");
    }
    if (url.pathname !== "/" || url.search || url.hash) {
      add("error", "APP_URL must be an origin only (no path, query or hash).");
    }
    if (appUrl.endsWith("/")) add("warn", "APP_URL has a trailing slash; remove it.");
    if (url.hostname.startsWith("www.")) {
      add("warn", "APP_URL uses www. Keep the same host canonical in Vercel to avoid a redirect loop.");
    }
    add("info", `OAuth callback to register: ${appUrl.replace(/\/$/, "")}/api/auth/github/callback`);
  } catch {
    add("error", "APP_URL is not a valid absolute URL.");
  }
}

/* ------------------------------ DATABASE -------------------------------- */
const databaseUrl = value("DATABASE_URL");
if (!databaseUrl) {
  add("error", "DATABASE_URL is missing. Vercel cannot reach your local PostgreSQL.");
} else {
  try {
    const url = new URL(databaseUrl);
    if (!["postgres:", "postgresql:"].includes(url.protocol)) {
      add("error", "DATABASE_URL must be a PostgreSQL connection string.");
    }
    if (["localhost", "127.0.0.1", "0.0.0.0"].includes(url.hostname)) {
      add("error", "DATABASE_URL points to localhost; use a managed Postgres (Neon, Supabase, RDS…).");
    }
    if (databaseUrl.includes("[YOUR") || url.hostname.includes("YOUR_")) {
      add("error", "DATABASE_URL still contains a placeholder.");
    }
    if (!url.searchParams.has("sslmode")) {
      add("warn", "DATABASE_URL has no sslmode parameter; most managed providers require sslmode=require.");
    }
    if (url.port === "5432") {
      add("warn", "Port 5432 may be a direct connection. Serverless functions should use the pooled port (6543 or a pgbouncer URL).");
    }
  } catch {
    add("error", "DATABASE_URL is not a valid URL.");
  }
}

/* --------------------------- test-only switches -------------------------- */
// `E2E_STUB=1` + `GITHUB_API_BASE_URL` redirect GitHub REST calls (including the
// user's access token) to a local stub. They exist only for `npm run test:e2e`
// and must never reach a deployed environment.
if (value("E2E_STUB") || value("GITHUB_API_BASE_URL")) {
  add(
    "error",
    "E2E_STUB / GITHUB_API_BASE_URL are test-only and would send GitHub calls elsewhere; unset them before deploying.",
  );
}

/* ------------------------------ migrations ------------------------------ */
// The schema is only reproducible if the migration history is committed, and
// `db push` cannot provide that history. The files themselves are checked here
// because `migrate status` needs a reachable database.
const migrationsDir = "prisma/migrations";
let migrations = [];
try {
  migrations = fs
    .readdirSync(migrationsDir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();
} catch {
  migrations = [];
}
if (migrations.length === 0) {
  add("error", `${migrationsDir} is missing or empty: an empty database cannot be built.`);
} else {
  add(
    "info",
    `Migrations: ${migrations.join(", ")}. Apply them with npm run db:deploy; verify with npx prisma migrate status.`,
  );
  try {
    const pkg = JSON.parse(fs.readFileSync("package.json", "utf8"));
    if (pkg.scripts && pkg.scripts["db:push"]) {
      add("warn", "package.json still exposes db:push; production schema changes must use npm run db:deploy.");
    }
  } catch {
    add("warn", "package.json could not be read; unable to confirm the migration commands.");
  }
}

/* ------------------------------- secrets -------------------------------- */
const authSecret = value("AUTH_SECRET");
if (!authSecret) add("error", "AUTH_SECRET is missing (`openssl rand -base64 32`).");
else if (authSecret.length < 32) add("warn", "AUTH_SECRET is shorter than 32 characters.");

const encryptionKey = value("TOKEN_ENCRYPTION_KEY");
if (!encryptionKey) {
  add("error", "TOKEN_ENCRYPTION_KEY is missing (`openssl rand -base64 32`).");
} else {
  const bytes = Buffer.from(encryptionKey, "base64").length;
  if (bytes !== 32) add("error", `TOKEN_ENCRYPTION_KEY must decode to 32 bytes (found ${bytes}).`);
}

/* ------------------------- cron and monitoring -------------------------- */
const cronSecret = value("CRON_SECRET");
if (!cronSecret) {
  add(
    "warn",
    "CRON_SECRET is unset: /api/cron/cleanup always answers 401, so expired sessions and old audits are never purged.",
  );
} else if (cronSecret.length < 24) {
  add("warn", "CRON_SECRET is short; use at least 32 random hex characters (`openssl rand -hex 32`).");
}

const reportOnly = value("CSP_REPORT_ONLY");
if (reportOnly && reportOnly !== "true" && reportOnly !== "false") {
  add("warn", "CSP_REPORT_ONLY must be \"true\" or \"false\"; anything else keeps the policy enforced.");
}
if (reportOnly === "true") {
  add("warn", "CSP_REPORT_ONLY is enabled: the policy is observed, not enforced. Switch it off once the reports are clean.");
}

const cspReportUri = value("CSP_REPORT_URI");
if (cspReportUri && !/^https:\/\//.test(cspReportUri)) {
  add("error", "CSP_REPORT_URI must be an https URL; browsers drop reports sent over http.");
}

const sentryDsn = value("SENTRY_DSN");
if (sentryDsn && !/^https:\/\//.test(sentryDsn)) {
  add("error", "SENTRY_DSN must be an https DSN; events are dropped otherwise.");
}

/* ---------------------------- GitHub OAuth ------------------------------ */
if (!value("GITHUB_CLIENT_ID")) add("error", "GITHUB_CLIENT_ID is missing.");
if (!value("GITHUB_CLIENT_SECRET")) add("error", "GITHUB_CLIENT_SECRET is missing.");
const scopes = value("GITHUB_OAUTH_SCOPES");
if (scopes) {
  const list = scopes.split(/[\s,]+/).filter(Boolean);
  if (!list.includes("user")) add("warn", "GITHUB_OAUTH_SCOPES lacks `user`: profile bio updates will be unavailable.");
  if (!list.includes("public_repo")) add("warn", "GITHUB_OAUTH_SCOPES lacks `public_repo`: README publishing will fail.");
  if (list.includes("repo")) add("warn", "GITHUB_OAUTH_SCOPES requests `repo`, which is broader than needed for public repositories.");
} else {
  add("warn", "GITHUB_OAUTH_SCOPES is unset; the default scopes are read:user user:email public_repo.");
}

/* --------------------------- public variables --------------------------- */
for (const [key, raw] of Object.entries(process.env)) {
  if (!key.startsWith("NEXT_PUBLIC_") && !key.startsWith("VITE_")) continue;
  if (/SECRET|TOKEN|PRIVATE|SERVICE_ROLE|PASSWORD|AUTH_SECRET/i.test(key)) {
    add("error", `${key} looks like a secret but uses a public prefix; it will be exposed to the browser.`);
  }
  if (raw && /^(SECRET|TOKEN):/i.test(raw)) {
    add("error", `${key} contains something that looks like a secret value.`);
  }
}

/* ------------------------------ footer links ---------------------------- */
for (const key of [
  "NEXT_PUBLIC_BUYMEACOFFEE_URL",
  "BUYMEACOFFEE_URL",
  "VITE_BUYMEACOFFEE_URL",
  "NEXT_PUBLIC_GITHUB_REPO_URL",
  "NEXT_PUBLIC_GITHUB_SPONSORS_URL",
]) {
  const raw = value(key);
  if (raw && !/^https:\/\//.test(raw)) add("warn", `${key} is not an https URL; the footer will hide it.`);
}

/* -------------------------------- git ----------------------------------- */
try {
  const status = execSync("git status --porcelain", { encoding: "utf8" }).trim();
  if (status) {
    add("warn", "Working tree has uncommitted changes: a Vercel Git deployment only sees pushed commits.");
  }
} catch {
  add("warn", "git is unavailable; cannot verify that the deployment branch is up to date.");
}

/* ------------------------------- report --------------------------------- */
const order = { error: 0, warn: 1, info: 2 };
results.sort((left, right) => order[left.level] - order[right.level]);

const icon = { error: "✖", warn: "⚠", info: "ℹ" };
console.log(`\nDeployment readiness (Node ${process.version})\n`);
for (const result of results) {
  console.log(`  ${icon[result.level]} ${result.message}`);
}

const errors = results.filter((result) => result.level === "error").length;
const warnings = results.filter((result) => result.level === "warn").length;
console.log(`\n${errors} error(s), ${warnings} warning(s). Nothing was deployed.\n`);

process.exit(errors > 0 ? 1 : 0);
