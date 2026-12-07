import { expect, test, type Page } from "@playwright/test";

const PUBLIC_PAGES = ["/", "/login", "/docs", "/theme/e2e-public-theme"];

/** Console messages the browser emits when a directive blocks a resource. */
function watchPolicy(page: Page) {
  const blocked: string[] = [];
  page.on("console", (message) => {
    if (/content security policy|refused to (load|execute|apply|frame)/i.test(message.text())) {
      blocked.push(message.text());
    }
  });
  return blocked;
}

test("pages ship a fresh nonce policy without violations", async ({ page, request }) => {
  const blocked = watchPolicy(page);
  for (const path of PUBLIC_PAGES) await page.goto(path);
  await page.goto("/dashboard/themes");
  await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();

  const first = await request.get("/");
  const second = await request.get("/");
  const policyA = first.headers()["content-security-policy"];
  const policyB = second.headers()["content-security-policy"];

  expect(policyA).toContain("script-src 'self' 'nonce-");
  expect(policyA).toContain("'strict-dynamic'");
  expect(policyA).not.toContain("'unsafe-inline' 'strict-dynamic'");
  expect(policyA).toContain("object-src 'none'");
  expect(policyA).toContain("upgrade-insecure-requests");
  // A new nonce per response: a stolen one cannot be reused.
  expect(policyA).not.toBe(policyB);

  expect(blocked).toEqual([]);
});

test("inline scripts carry the request nonce", async ({ page }) => {
  await page.goto("/");
  const nonce = await page.evaluate(() => {
    const script = document.querySelector("script:not([src])");
    return script?.getAttribute("nonce") ?? null;
  });
  const policy = (await page.request.get("/")).headers()["content-security-policy"];
  expect(nonce, "Next bootstrap script is nonced").toBeTruthy();
  expect(policy).toContain(`'nonce-${nonce}'`);
});

test("theme preview is sandboxed and renders the static site", async ({ page }) => {
  const blocked = watchPolicy(page);
  await page.goto("/theme/e2e-public-theme");

  const preview = page.locator('iframe[title*="static site preview"]');
  await expect(preview).toBeVisible();
  // No allow-scripts, no allow-same-origin: the Pages document is inert.
  await expect(preview).toHaveAttribute("sandbox", "");
  await expect(preview).toHaveAttribute("referrerpolicy", "no-referrer");

  const frame = page.frameLocator('iframe[title*="static site preview"]');
  await expect(frame.locator(".title")).toBeVisible();
  await expect(frame.locator('meta[http-equiv="Content-Security-Policy"]')).toHaveAttribute(
    "content",
    /default-src 'none'/,
  );

  expect(blocked).toEqual([]);
});
