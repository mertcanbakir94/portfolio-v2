import { expect, test, type Locator, type Page } from "@playwright/test";

/* How the images and flows of a case study sit on a phone, and that wide screens keep their own layout. */

const PHONE = { width: 390, height: 844 };

const CASES = [
  { path: "/en/work/uyar-global", section: "#cs-home", desktop: "The products page in a desktop browser", mobile: "The products page on a phone", flow: "#cs-ia" },
  { path: "/en/work/caregarden", section: "#cs-panel", desktop: "The dashboard in a desktop browser", mobile: "The dashboard on a phone", flow: "#cs-fast" },
] as const;

/** The stage a picture stands on: the figure's own ground. */
const stage = (page: Page, section: string, picture: Locator): Locator => page.locator(`${section} figure`).filter({ has: picture });

async function boxOf(target: Locator) {
  const box = await target.boundingBox();
  if (!box) throw new Error("not on the page");
  return box;
}

for (const c of CASES) {
  test.describe(c.path, () => {
    const stages = (page: Page) => ({
      desktop: stage(page, c.section, page.getByRole("button", { name: c.desktop })),
      mobile: stage(page, c.section, page.getByRole("img", { name: c.mobile })),
    });

    test("stacks the desktop window and its phone version on a phone", async ({ page }) => {
      await page.setViewportSize(PHONE);
      await page.goto(c.path);
      const { desktop, mobile } = stages(page);
      const [top, bottom] = [await boxOf(desktop), await boxOf(mobile)];
      expect(bottom.y).toBeGreaterThanOrEqual(top.y + top.height);
      expect(bottom.width).toBeCloseTo(top.width, 0);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
    });

    test("sets them side by side on a wide screen, equally tall", async ({ page }) => {
      await page.goto(c.path);
      const { desktop, mobile } = stages(page);
      const [left, right] = [await boxOf(desktop), await boxOf(mobile)];
      expect(right.x).toBeGreaterThanOrEqual(left.x + left.width);
      expect(left.width).toBeGreaterThan(right.width * 1.5);
      expect(right.height).toBeCloseTo(left.height, 0);
    });

    test("wraps the flow instead of listing one step per row on a phone", async ({ page }) => {
      await page.setViewportSize(PHONE);
      await page.goto(c.path);
      const steps = page.locator(`${c.flow} ol > li`);
      await expect(steps).toHaveCount(7);
      const rows = new Set(await steps.evaluateAll((items) => items.map((item) => Math.round(item.getBoundingClientRect().top))));
      expect(rows.size).toBeLessThanOrEqual(5);
    });
  });
}
