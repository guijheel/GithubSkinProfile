import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { encryptToken } from "../../src/lib/crypto";
import { db } from "../../src/lib/db";
import { SESSION_COOKIE } from "../../src/lib/session-cookie";
import { createSessionRecord } from "../../src/lib/session-store";
import { BUILTIN_THEMES } from "../../src/lib/themes/builtin";

const GITHUB_ID = 989898;
/** Published so the CSP spec can open a theme page and its sandboxed preview. */
export const PUBLIC_THEME_SLUG = "e2e-public-theme";
const USERNAME = "e2e-alice";
const STUB_TOKEN = process.env.GITHUB_STUB_TOKEN ?? "e2e-token";

const AUTH_DIR = path.dirname(fileURLToPath(new URL("./.auth/state.json", import.meta.url)));
const STATE_FILE = path.join(AUTH_DIR, "state.json");

export default async function globalSetup() {
  if (!process.env.DATABASE_URL) {
    throw new Error(
      "DATABASE_URL must be exported before running the E2E suite (the migrations must already be applied with `npm run db:deploy`).",
    );
  }
  if (!process.env.TOKEN_ENCRYPTION_KEY) {
    throw new Error("TOKEN_ENCRYPTION_KEY must be exported: the seeded GitHub token is encrypted.");
  }

  // Start from a clean slate for this dedicated account. Cascades remove skins,
  // themes, versions, deployments and sessions from a previous run.
  await db.user.deleteMany({ where: { githubId: GITHUB_ID } });

  const user = await db.user.create({
    data: {
      githubId: GITHUB_ID,
      username: USERNAME,
      name: "E2E Alice",
      email: "e2e@example.com",
      bio: "End-to-end test profile",
      followers: 3,
      following: 4,
      publicRepos: 5,
      lastSyncedAt: new Date(),
    },
  });

  await db.gitHubConnection.create({
    data: {
      userId: user.id,
      encryptedAccessToken: encryptToken(STUB_TOKEN),
      scopes: "user user:email public_repo",
      githubLogin: USERNAME,
    },
  });

  const sample = BUILTIN_THEMES[0]?.theme;
  if (!sample) throw new Error("BUILTIN_THEMES is empty: cannot seed a public theme for the CSP spec.");
  await db.theme.create({
    data: {
      userId: user.id,
      name: sample.name,
      description: sample.description,
      category: sample.category,
      tags: [...sample.tags],
      slug: PUBLIC_THEME_SLUG,
      // Round-tripped so Prisma receives a plain JSON value.
      document: JSON.parse(JSON.stringify(sample)),
      colors: JSON.parse(JSON.stringify(sample.colors)),
      version: sample.version,
      isPublic: true,
    },
  });

  // Same helper the application uses, so the cookie format (and later the
  // token hash) can never drift from the real login flow.
  const { token, expiresAt } = await createSessionRecord(user.id);

  await fs.mkdir(AUTH_DIR, { recursive: true });
  await fs.writeFile(
    STATE_FILE,
    JSON.stringify(
      {
        cookies: [
          {
            name: SESSION_COOKIE,
            value: token,
            domain: "127.0.0.1",
            path: "/",
            expires: Math.floor(expiresAt.getTime() / 1000),
            httpOnly: true,
            secure: false,
            sameSite: "Lax",
          },
        ],
        origins: [],
      },
      null,
      2,
    ),
  );

  await db.$disconnect();
}
