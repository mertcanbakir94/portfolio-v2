import { expect, test, type Page } from "@playwright/test";

/* Read-only: opens the live pages and the panel's sign-in screen, never submits a form. */

const PANEL_URL = process.env.LIVE_PANEL_URL ?? "https://panel.mertcanbakir.com";

async function watch(page: Page): Promise<string[]> {
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(`console: ${message.text()}`);
  });
  page.on("pageerror", (error) => errors.push(`pageerror: ${error.message}`));
  page.on("response", (response) => {
    if (response.status() >= 400 && new URL(response.url()).host === new URL(page.url() || response.url()).host)
      errors.push(`${response.status()} ${response.url()}`);
  });
  return errors;
}

async function checkPage(page: Page, path: string): Promise<void> {
  const errors = await watch(page);
  const response = await page.goto(path, { waitUntil: "load" });
  expect(response?.status(), `${path} status`).toBeLessThan(400);
  await expect(page.locator("h1").first()).toBeVisible();
  // scroll through once so lazy images and scroll effects run
  await page.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += window.innerHeight / 2) {
      window.scrollTo(0, y);
      await new Promise((resolve) => setTimeout(resolve, 60));
    }
    window.scrollTo(0, 0);
  });
  await page.waitForTimeout(500);
  const sideways = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(sideways, `${path} scrolls sideways by ${sideways}px`).toBeLessThanOrEqual(1);
  const broken = await page.evaluate(() =>
    [...document.images].filter((image) => image.complete && image.naturalWidth === 0 && image.currentSrc).map((image) => image.currentSrc),
  );
  expect(broken, `${path} broken images`).toEqual([]);
  expect(errors, `${path} errors`).toEqual([]);
}

for (const locale of ["tr", "en"]) {
  test(`home /${locale}`, async ({ page }) => {
    await checkPage(page, `/${locale}`);
  });

  test(`case studies /${locale}`, async ({ page }) => {
    await page.goto(`/${locale}`);
    const links = await page
      .locator(`a[href*="/${locale}/work/"]`)
      .evaluateAll((anchors) => [...new Set(anchors.map((anchor) => new URL((anchor as HTMLAnchorElement).href).pathname))]);
    expect(links.length, "case-study links on the home page").toBeGreaterThan(0);
    for (const path of links) await checkPage(page, path);
  });
}

test("the panel sign-in screen opens (nothing is submitted)", async ({ page }) => {
  const errors = await watch(page);
  const response = await page.goto(`${PANEL_URL}/login`);
  expect(response?.status()).toBeLessThan(400);
  await expect(page.locator('input[name="email"]')).toBeVisible();
  await expect(page.locator('input[name="password"]')).toBeVisible();
  await expect(page.getByRole("button", { name: "Giriş yap" })).toBeVisible();
  expect(errors).toEqual([]);
});

test("the panel is not served on the public host", async ({ page }) => {
  const response = await page.goto("/panel/login");
  expect(response?.status()).toBe(404);
});
