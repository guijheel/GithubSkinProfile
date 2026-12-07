import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

/** Serious and critical violations fail the suite. */
async function audit(page: import("@playwright/test").Page, path: string) {
  await page.goto(path);
  const results = await new AxeBuilder({ page }).analyze();

  const blocking = results.violations.filter(
    (violation) => violation.impact === "serious" || violation.impact === "critical",
  );

  expect(
    blocking.map((violation) => `${path} → ${violation.id} (${violation.nodes.length} nodes)`),
  ).toEqual([]);
}

test("public pages have no serious accessibility violations", async ({ browser }) => {
  const context = await browser.newContext();
  const page = await context.newPage();
  try {
    for (const path of ["/", "/login", "/docs"]) {
      await audit(page, path);
    }
  } finally {
    await context.close();
  }
});

test("dashboard pages have no serious accessibility violations", async ({ page }) => {
  for (const path of ["/dashboard", "/dashboard/themes"]) {
    await audit(page, path);
  }
});
