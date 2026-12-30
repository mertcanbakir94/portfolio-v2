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

    for (const [screen, width, columns, rows] of [["a phone", 390, 2, 4], ["a wide screen", 1280, 4, 2]] as const) {
      test(`sets the flow as cards, ${columns} in a row, on ${screen}`, async ({ page }) => {
        await page.setViewportSize({ width, height: 844 });
        await page.goto(c.path);
        const steps = page.locator(`${c.flow} ol > li:visible`);
        await expect(steps).toHaveCount(7);
        const boxes = await steps.evaluateAll((items) => items.map((item) => item.getBoundingClientRect().toJSON() as { top: number; right: number }));
        const tops = boxes.map((box) => Math.round(box.top));
        expect(new Set(tops).size).toBe(rows);
        expect(tops.filter((top) => top === tops[0])).toHaveLength(columns);
        // the last card closes its row
        expect(boxes[6].right).toBeCloseTo(boxes[columns - 1].right, 0);
      });
    }
  });
}

test.describe("wireframes at three breakpoints", () => {
  const images = (page: Page) => page.locator("#cs-wireframes figure > button");
  const boxes = async (page: Page) => {
    await expect(images(page)).toHaveCount(3);
    return Promise.all([0, 1, 2].map((i) => boxOf(images(page).nth(i))));
  };

  test("fill the container in one row at one height on a wide screen", async ({ page }) => {
    await page.goto("/en/work/uyar-global");
    const [desktop, tablet, mobile] = await boxes(page);
    expect(Math.abs(tablet.height - desktop.height)).toBeLessThanOrEqual(2);
    expect(Math.abs(mobile.height - desktop.height)).toBeLessThanOrEqual(2);
    // the same width as the images of the next section
    const next = await boxOf(page.locator("#cs-home figure").first());
    expect(desktop.x).toBeLessThanOrEqual(next.x);
    expect(mobile.x + mobile.width - desktop.x).toBeGreaterThan(next.width);
  });

  test("give the desktop its own row on a phone, tablet and phone share the next", async ({ page }) => {
    await page.setViewportSize(PHONE);
    await page.goto("/en/work/uyar-global");
    const [desktop, tablet, mobile] = await boxes(page);
    expect(tablet.y).toBeGreaterThan(desktop.y + desktop.height);
    expect(mobile.y).toBeCloseTo(tablet.y, 0);
    expect(mobile.x + mobile.width).toBeCloseTo(desktop.x + desktop.width, 0);
  });
});
