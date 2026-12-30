import { expect, test, type Locator, type Page } from "@playwright/test";

/* How the images and flows of a case study sit on a phone, and that wide screens keep their own layout. */

const PHONE = { width: 390, height: 844 };

const CASES = [
  { path: "/en/work/uyar-global", section: "#cs-home", desktop: "The products page in a desktop browser", mobile: "The products page on a phone", flow: "#cs-ia" },
  { path: "/en/work/caregarden", section: "#cs-panel", desktop: "The dashboard in a desktop browser", mobile: "The dashboard on a phone", flow: "#cs-fast" },
] as const;

/** The figure a picture sits in. */
const figure = (page: Page, section: string, picture: Locator): Locator => page.locator(`${section} figure`).filter({ has: picture });

async function boxOf(target: Locator) {
  const box = await target.boundingBox();
  if (!box) throw new Error("not on the page");
  return box;
}

for (const c of CASES) {
  test.describe(c.path, () => {
    const figures = (page: Page) => ({
      desktop: figure(page, c.section, page.getByRole("button", { name: c.desktop })),
      mobile: figure(page, c.section, page.getByRole("img", { name: c.mobile })),
    });

    test("stacks the desktop window and its phone version on a phone", async ({ page }) => {
      await page.setViewportSize(PHONE);
      await page.goto(c.path);
      const { desktop, mobile } = figures(page);
      const [top, bottom] = [await boxOf(desktop), await boxOf(mobile)];
      expect(bottom.y).toBeGreaterThanOrEqual(top.y + top.height);
      expect(bottom.width).toBeCloseTo(top.width, 0);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
    });

    test("sets them side by side on a wide screen, on one line", async ({ page }) => {
      await page.goto(c.path);
      const { desktop, mobile } = figures(page);
      const [left, right] = [await boxOf(desktop), await boxOf(mobile)];
      expect(right.x).toBeGreaterThanOrEqual(left.x + left.width);
      expect(left.width).toBeGreaterThan(right.width * 1.5);
      expect(right.y + right.height / 2).toBeCloseTo(left.y + left.height / 2, 0);
    });

    test("sets the flow as two rows of steps on a phone", async ({ page }) => {
      await page.setViewportSize(PHONE);
      await page.goto(c.path);
      const steps = page.locator(`${c.flow} ol > li:visible`);
      await expect(steps).toHaveCount(7);
      const rows = new Set(await steps.evaluateAll((items) => items.map((item) => Math.round(item.getBoundingClientRect().top))));
      expect(rows.size).toBe(2);
    });
  });
}
