import { expect, test } from "@playwright/test";

const STUB = process.env.GITHUB_API_BASE_URL ?? "http://127.0.0.1:4010";

test.describe.configure({ mode: "serial" });

test.describe("skin lifecycle", () => {
  test.beforeAll(async ({ request }) => {
    const reset = await request.post(`${STUB}/__reset`);
    expect(reset.ok()).toBeTruthy();
  });

  test("creates, edits and previews a skin", async ({ page }) => {
    await page.goto("/dashboard/templates");
    await page.getByRole("button", { name: /blank skin/i }).click();
    await page.getByLabel("Skin name").fill("E2E Skin");
    await page.getByRole("button", { name: /create skin/i }).click();

    await expect(page).toHaveURL(/\/dashboard\/editor\/[A-Za-z0-9_-]+$/);
    await expect(page.getByText("Unsaved changes")).toHaveCount(0);

    await page.getByLabel("Skin name").fill("E2E Skin edited");
    await expect(page.getByText("Unsaved changes")).toBeVisible();

    await page.getByRole("button", { name: /save changes/i }).click();
    await expect(page.getByRole("button", { name: /^saved$/i })).toBeDisabled();
    await expect(page.getByText("Unsaved changes")).toHaveCount(0);

    // The preview shows the exact README the publish step would write.
    await expect(page.getByText(/Hi, I'm E2E Alice/)).toBeVisible();
  });

  test("publishes only after reviewing the diff, then restores the backup", async ({
    page,
    request,
  }) => {
    await page.goto("/dashboard/editor");
    await expect(page).toHaveURL(/\/dashboard\/editor\/[A-Za-z0-9_-]+$/);

    await page.getByRole("button", { name: /apply to github/i }).click();
    await expect(page.getByText("Repository found")).toBeVisible();
    await expect(page.getByText("README.md")).toBeVisible();
    await expect(page.getByText("Raw Markdown")).toBeVisible();

    const publish = page.getByRole("button", { name: /publish readme/i });
    await expect(publish).toBeDisabled();
    await page.getByRole("checkbox").check();
    await expect(publish).toBeEnabled();
    await publish.click();

    await expect(page.getByText("Published successfully")).toBeVisible();

    const state = (await (await request.get(`${STUB}/__state`)).json()) as {
      commits: number;
      readme: string;
    };
    expect(state.commits).toBe(1);
    expect(state.readme).toContain("Hi, I'm E2E Alice");

    // The publish created a version holding the previous README.
    await page.goto("/dashboard/deployments");
    page.once("dialog", (dialog) => dialog.accept());
    await page.getByRole("button", { name: /^restore$/i }).first().click();
    await expect(page.getByText("Version restored to the skin")).toBeVisible();
  });
});
