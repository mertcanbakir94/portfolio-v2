import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { VIEWPORTS, collectErrors, overflowsSideways } from "./helpers";

/* The light and dark theme of the public site: where its switch is, what it remembers, and that text reads in the dark. */

const html = (page: Page) => page.locator("html");
const barToggle = (page: Page) => page.locator("header").getByRole("button", { name: /^(Koyu tema|Dark theme)$/ });

async function contrastProblems(page: Page): Promise<string[]> {
  const results = await new AxeBuilder({ page }).withRules(["color-contrast"]).analyze();
  return results.violations.flatMap((violation) => violation.nodes.map((node) => `${node.target.join(" ")} :: ${node.failureSummary?.split("\n")[1]?.trim() ?? ""}`));
}

/** Scrolls to the end, so everything that comes in on scroll is on the page. */
async function reveal(page: Page): Promise<void> {
  await page.evaluate(async () => {
    for (let y = 0; y < document.documentElement.scrollHeight; y += 600) {
      window.scrollTo(0, y);
      await new Promise((done) => setTimeout(done, 80));
    }
    window.scrollTo(0, 0);
    // what is still fading in would be measured half see-through
    await Promise.all(document.getAnimations().filter((a) => a.effect?.getTiming().iterations !== Infinity).map((a) => a.finished.catch(() => undefined)));
    await new Promise((done) => setTimeout(done, 1000));
  });
}

test.use({ reducedMotion: "reduce" });

test.describe("the theme switch", () => {
  test("is in the bar on desktop, and the choice survives a reload and a language change", async ({ page }) => {
    await page.goto("/tr");
    await expect(html(page)).toHaveAttribute("data-theme", "light");
    const toggle = barToggle(page);
    await expect(toggle).toHaveAttribute("aria-pressed", "false");
    await toggle.click();
    await expect(html(page)).toHaveAttribute("data-theme", "dark");
    await expect(toggle).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator("body")).toHaveCSS("background-color", "rgb(10, 10, 10)");

    await page.reload();
    await expect(html(page)).toHaveAttribute("data-theme", "dark");

    await page.locator("header").getByRole("button", { name: /^EN,/ }).click();
    await expect(page).toHaveURL(/\/en/);
    await expect(html(page)).toHaveAttribute("lang", "en");
    await expect(html(page)).toHaveAttribute("data-theme", "dark");

    await barToggle(page).click();
    await expect(html(page)).toHaveAttribute("data-theme", "light");
  });

  test("is in the menu on phones, not in the bar", async ({ page }) => {
    await page.setViewportSize(VIEWPORTS.phone);
    await page.goto("/tr");
    await expect(barToggle(page)).toBeHidden();
    await page.getByRole("button", { name: "Menüyü aç" }).click();
    const menu = page.locator("#site-menu");
    const toggle = menu.getByRole("button", { name: "Koyu tema" });
    await toggle.click();
    await expect(html(page)).toHaveAttribute("data-theme", "dark");
    await expect(toggle).toHaveAttribute("aria-pressed", "true");
    await toggle.click();
    await expect(html(page)).toHaveAttribute("data-theme", "light");
    // it fits beside the contact button on the narrowest phones too
    await page.setViewportSize({ width: 320, height: 640 });
    await expect(toggle).toBeInViewport({ ratio: 1 });
  });

  test("follows the device until the visitor chooses", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "dark" });
    await page.goto("/tr");
    await expect(html(page)).toHaveAttribute("data-theme", "dark");
    // the button knows the theme once the page has hydrated: from then on the device is followed
    await expect(barToggle(page)).toHaveAttribute("aria-pressed", "true");
    await page.emulateMedia({ colorScheme: "light" });
    await expect(html(page)).toHaveAttribute("data-theme", "light");
    await barToggle(page).click();
    await page.emulateMedia({ colorScheme: "dark" });
    await page.emulateMedia({ colorScheme: "light" });
    await expect(html(page)).toHaveAttribute("data-theme", "dark");
  });

  test("leaves room for the rest of the bar on every width", async ({ page }) => {
    for (const size of Object.values(VIEWPORTS)) {
      await page.setViewportSize(size);
      await page.goto("/tr");
      expect(await overflowsSideways(page), `${size.width}px`).toBe(false);
    }
  });
});

test.describe("the dark theme", () => {
  test.use({ colorScheme: "dark" });

  for (const path of ["/tr", "/tr/work/tovivu", "/tr/work/uyar-global", "/tr/yok"]) {
    for (const size of ["desktop", "phone"] as const) {
      test(`${path} reads on ${size}`, async ({ page }) => {
        await page.setViewportSize(VIEWPORTS[size]);
        await page.goto(path);
        await reveal(page);
        expect(await contrastProblems(page)).toEqual([]);
      });
    }
  }

  test("form errors read", async ({ page }) => {
    await page.goto("/tr#contact");
    await page.locator("#contact").getByRole("button", { name: "Mesajı gönder" }).click();
    await expect(page.locator("#contact [aria-invalid='true']")).toHaveCount(4);
    expect(await contrastProblems(page)).toEqual([]);
  });

  test("shows the cut-out of a mockup, not its light original, and runs its script under the page's policy", async ({ page }) => {
    const errors = await collectErrors(page, async () => {
      await page.goto("/tr/work/tovivu");
      await expect(html(page)).toHaveAttribute("data-theme", "dark");
      const cutout = page.locator('img[src*="habit-hand-dark.webp"]').first();
      await cutout.scrollIntoViewIfNeeded();
      await expect(cutout).toBeVisible();
      await expect.poll(() => cutout.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
      await expect(page.locator('img[src*="habit-hand.jpg"]').first()).toBeHidden();
      // a dark drawing without a ground: its light version stands in
      await expect(page.locator('img[src$="bento-type-dark.webp"]')).toBeVisible();
      await expect(page.locator('img[src$="bento-type.svg"]')).toBeHidden();
    });
    expect(errors).toEqual([]);
  });
});
