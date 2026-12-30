import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { PANEL, VIEWPORTS, ZOOM_RULES, overflowsSideways, signIn, tabKey } from "./helpers";

/* Automated accessibility checks (axe, WCAG 2.2 A + AA) and a sideways-scroll check for every
   panel page, in the light and the dark theme. Axe finds only part of the possible problems;
   keyboard paths are covered by the feature specs. */

const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

const PAGES: { name: string; path: string; heading: string }[] = [
  { name: "overview", path: "", heading: "Genel bakış" },
  { name: "projects", path: "/projects", heading: "Projeler" },
  { name: "project editor · general", path: "/projects/tovivu?tab=general", heading: "Tovivu" },
  { name: "project editor · case study", path: "/projects/tovivu?tab=case", heading: "Tovivu" },
  { name: "project editor · cover", path: "/projects/tovivu?tab=cover", heading: "Tovivu" },
  { name: "project editor · seo", path: "/projects/tovivu?tab=seo", heading: "Tovivu" },
  { name: "home", path: "/home", heading: "Anasayfa" },
  { name: "home · approach", path: "/home?section=approach", heading: "Anasayfa" },
  { name: "experience", path: "/experience", heading: "Deneyim" },
  { name: "home · photographs", path: "/home?section=photos", heading: "Anasayfa" },
  { name: "photographs", path: "/photos", heading: "Fotoğraflar" },
  { name: "media", path: "/media", heading: "Medya" },
  { name: "media · list", path: "/media?view=list", heading: "Medya" },
  { name: "translations", path: "/translations", heading: "Çeviriler" },
  { name: "settings · general", path: "/settings?tab=general", heading: "SEO ve ayarlar" },
  { name: "settings · seo", path: "/settings?tab=seo", heading: "SEO ve ayarlar" },
  { name: "settings · social", path: "/settings?tab=social", heading: "SEO ve ayarlar" },
  { name: "settings · languages", path: "/settings?tab=languages", heading: "SEO ve ayarlar" },
];

interface Violation {
  id: string;
  impact: string | null | undefined;
  nodes: string[];
}

async function violations(page: Page): Promise<Violation[]> {
  const results = await new AxeBuilder({ page }).withTags(WCAG_TAGS).disableRules(ZOOM_RULES).analyze();
  return results.violations.map((violation) => ({
    id: violation.id,
    impact: violation.impact,
    nodes: violation.nodes.slice(0, 5).map((node) => `${node.target.join(" ")} :: ${node.failureSummary?.split("\n")[1]?.trim() ?? ""}`),
  }));
}

async function setTheme(page: Page, theme: "dark" | "light"): Promise<void> {
  const isDark = await page.locator("html").evaluate((element) => element.classList.contains("dark"));
  if (isDark === (theme === "dark")) return;
  await page.getByRole("button", { name: "Hesap menüsü" }).click();
  await page.getByRole("menuitem", { name: theme === "dark" ? "Koyu tema" : "Açık tema" }).click();
  if (theme === "dark") await expect(page.locator("html")).toHaveClass(/dark/);
  else await expect(page.locator("html")).not.toHaveClass(/dark/);
}

test("the sign-in screen has no detectable accessibility problems", async ({ page }) => {
  await page.goto(`${PANEL}/login`);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  expect(await violations(page)).toEqual([]);
});

test.describe("panel pages", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page);
  });

  for (const entry of PAGES) {
    test(`${entry.name}: no detectable accessibility problems in the light theme`, async ({ page }) => {
      await page.goto(`${PANEL}${entry.path}`);
      await expect(page.getByRole("heading", { level: 1, name: entry.heading })).toBeVisible();
      expect(await violations(page)).toEqual([]);
    });

    test(`${entry.name}: fits phone, tablet and wide screens`, async ({ page }) => {
      for (const size of [VIEWPORTS.phone, VIEWPORTS.tablet, VIEWPORTS.laptop, VIEWPORTS.wide]) {
        await page.setViewportSize(size);
        await page.goto(`${PANEL}${entry.path}`);
        await expect(page.getByRole("heading", { level: 1, name: entry.heading })).toBeVisible();
        expect(await overflowsSideways(page), `${size.width}px`).toBe(false);
      }
    });
  }

  test("every page keeps its contrast in the dark theme", async ({ page }) => {
    test.setTimeout(180_000);
    await setTheme(page, "dark");
    try {
      for (const entry of PAGES) {
        await page.goto(`${PANEL}${entry.path}`);
        await expect(page.getByRole("heading", { level: 1, name: entry.heading })).toBeVisible();
        expect(await violations(page), entry.name).toEqual([]);
      }
    } finally {
      await page.goto(PANEL);
      await setTheme(page, "light");
    }
  });

  test("the skip link is the first stop and moves focus to the content", async ({ page, browserName }) => {
    await page.goto(PANEL);
    await page.keyboard.press(tabKey(browserName));
    const skip = page.getByRole("link", { name: "İçeriğe geç" });
    await expect(skip).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page.locator("#panel-main")).toBeFocused();
  });

  test("reduced motion turns off transitions", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(PANEL);
    const duration = await page.getByRole("button", { name: "Hesap menüsü" }).evaluate((element) => getComputedStyle(element).transitionDuration);
    expect(Number.parseFloat(duration)).toBeLessThan(0.01);
  });
});
