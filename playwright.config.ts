import { defineConfig, devices } from "@playwright/test";

const PORT = Number(process.env.E2E_PORT ?? 3100);
const STUB_PORT = Number(process.env.E2E_STUB_PORT ?? 4010);
const baseURL = `http://127.0.0.1:${PORT}`;
const stubUrl = `http://127.0.0.1:${STUB_PORT}`;

/**
 * The E2E suite runs against `next build && next start`, because the security
 * headers (and later the CSP) only apply in production. GitHub is replaced by
 * `tests/e2e/github-stub.mjs` through the E2E_STUB switch, never by a test-only
 * branch in the application code.
 */
export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: false,
  workers: 1,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : [["list"]],
  globalSetup: "./tests/e2e/global-setup.ts",
  use: {
    baseURL,
    storageState: "tests/e2e/.auth/state.json",
    trace: "retain-on-failure",
  },
  projects: [
    { name: "e2e", testMatch: /.*\.e2e\.ts/, use: { ...devices["Desktop Chrome"] } },
    { name: "a11y", testMatch: /.*\.a11y\.ts/, use: { ...devices["Desktop Chrome"] } },
  ],
  webServer: [
    {
      command: "node tests/e2e/github-stub.mjs",
      url: `${stubUrl}/__health`,
      reuseExistingServer: !process.env.CI,
      timeout: 30_000,
      env: { GITHUB_STUB_PORT: String(STUB_PORT) },
    },
    {
      // Build and serve the production bundle: the suite must exercise what is
      // actually deployed, including the production-only security headers.
      command: `npm run build && npm run start -- --port ${PORT}`,
      url: baseURL,
      timeout: 300_000,
      reuseExistingServer: !process.env.CI,
      env: {
        E2E_STUB: "1",
        GITHUB_API_BASE_URL: stubUrl,
      },
    },
  ],
});
