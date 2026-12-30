import { expect, test, type Page } from "@playwright/test";
import { PANEL, overflowsSideways, settle, signIn } from "./helpers";

/* On an iPhone the panel stands still and scrolls inside <body>, so that iOS cannot zoom it (lib/box-scroll.ts). */
test.use({
  userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.3 Mobile/15E148 Safari/604.1",
  hasTouch: true,
  viewport: { width: 390, height: 844 },
});

const top = (page: Page) => page.evaluate(() => Math.round(document.body.scrollTop));

/** Scrolls the box and waits until its place has been remembered. */
async function scrollBox(page: Page, y: number): Promise<void> {
  await page.evaluate((to) => document.body.scrollTo(0, to), y);
  await expect.poll(() => page.evaluate(() => Number(sessionStorage.getItem(`scroll:${location.pathname}${location.search}`)))).toBe(y);
}

test("the site scrolls as a whole, so Safari can shrink its address bar", async ({ page }) => {
  await page.goto("/tr");
  await settle(page);
  await page.evaluate(() => window.scrollTo(0, 1500));
  expect(await page.evaluate(() => [Math.round(window.scrollY), document.body.scrollTop])).toEqual([1500, 0]);
});

test("the panel scrolls in the box, and a reload returns to the same place", async ({ page }) => {
  await signIn(page);
  await settle(page);
  await scrollBox(page, 200);
  expect(await page.evaluate(() => [window.scrollY, document.documentElement.scrollHeight - window.innerHeight])).toEqual([0, 0]);
  expect(await overflowsSideways(page)).toBe(false);
  await page.reload();
  await expect.poll(() => top(page)).toBe(200);
});

test("in the panel a new page starts at the top, and Back returns to the old place", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 500 });
  await signIn(page);
  await settle(page);
  await scrollBox(page, 200);
  await page.locator('main a[href$="/translations"]').first().evaluate((link: HTMLElement) => link.click());
  await expect(page).toHaveURL(/\/translations$/);
  await expect.poll(() => top(page)).toBe(0);
  await page.goBack();
  await expect(page).not.toHaveURL(/\/translations$/);
  await expect.poll(() => top(page)).toBe(200);
});
