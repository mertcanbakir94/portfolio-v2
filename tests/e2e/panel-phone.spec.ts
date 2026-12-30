import { expect, test } from "@playwright/test";
import { PANEL, signIn } from "./helpers";

test.use({ viewport: { width: 390, height: 844 } });

test("Deneyim opens at its top on a phone, with the menu beside the role's title", async ({ page }) => {
  await signIn(page);
  await page.goto(`${PANEL}/experience`);
  await expect(page.getByRole("heading", { level: 1, name: "Deneyim" })).toBeInViewport();
  expect(await page.evaluate(() => window.scrollY)).toBe(0);

  const card = page.locator("article").nth(1);
  const title = await card.getByRole("heading").first().boundingBox();
  const menu = await card.getByRole("button").last().boundingBox();
  // the menu starts on the title's row instead of dropping under it
  expect(menu!.y).toBeLessThan(title!.y + title!.height);

  // a card that is opened stops under the fixed bar
  await card.getByRole("button", { expanded: false }).first().click();
  await expect.poll(async () => (await card.boundingBox())!.y).toBeGreaterThanOrEqual(56);
});
