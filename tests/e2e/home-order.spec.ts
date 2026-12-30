import { expect, test, type Page } from "@playwright/test";
import { PANEL, overflowsSideways, publishAll, reload, signIn, visit, VIEWPORTS } from "./helpers";

/* The order of the home page's sections, moved in "Anasayfa". The specs share one store: the last test puts the order back. */

test.describe.configure({ mode: "serial" });

const rows = (page: Page) => page.getByRole("navigation", { name: "Bölümler" }).getByRole("link");
const handle = (page: Page, name: string) => page.getByRole("button", { name: `${name}: sırayı değiştirmek için sürükle` });
const BEFORE = ["Hero", "Seçili işler", "Deneyim", "Kökler", "Yetenekler", "Yaklaşım", "Fotoğraflar", "İletişim", "Footer"];
const AFTER = ["Hero", "Yaklaşım", "Seçili işler", "Deneyim", "Kökler", "Yetenekler", "Fotoğraflar", "İletişim", "Footer"];

async function save(page: Page): Promise<void> {
  await page.getByRole("button", { name: "Kaydet", exact: true }).click();
  await expect(page.getByText("Değişiklikler kaydedildi.")).toBeVisible();
}

const siteOrder = (page: Page) => page.locator("main section[id]").evaluateAll((sections) => sections.map((section) => section.id));

test.beforeEach(async ({ page }) => {
  await signIn(page);
});

test("the editor shows only the open section, also after the ones with career lists", async ({ page }) => {
  await visit(page, `${PANEL}/home`);
  const cards = page.locator("#home-form h2");
  const open = async (name: string, titles: string[]): Promise<void> => {
    await rows(page).filter({ hasText: name }).click();
    await expect(cards).toHaveText(titles);
  };
  await open("Kökler", ["Kökler", "Rakam, kazanımlar, ödüller ve eğitim"]);
  await open("Deneyim", ["Deneyim"]);
  await open("Yetenekler", ["Yetenekler", "Yetkinlik grupları ve diller"]);
  await open("Kökler", ["Kökler", "Rakam, kazanımlar, ödüller ve eğitim"]);
  await open("Hero", ["Hero"]);
});

test("a section is dragged to its new place and stays there after saving", async ({ page }) => {
  await visit(page, `${PANEL}/home`);
  await expect(rows(page)).toHaveText(BEFORE); // the order the site has
  await expect(handle(page, "Hero")).toHaveCount(0);
  await expect(handle(page, "Footer")).toHaveCount(0);

  const from = (await handle(page, "Yaklaşım").boundingBox())!;
  const to = (await handle(page, "Seçili işler").boundingBox())!;
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
  await page.mouse.down();
  await page.mouse.move(to.x + to.width / 2, to.y + to.height / 2, { steps: 12 });
  await page.mouse.up();

  await expect(rows(page)).toHaveText(AFTER);
  await expect(page.getByLabel("Ana cümle", { exact: true })).toBeVisible(); // the open section did not change
  await save(page);
  await reload(page);
  await expect(rows(page)).toHaveText(AFTER);
});

test("the site and its menus follow the order with the next publish", async ({ page }) => {
  await page.goto("/tr");
  const before = await siteOrder(page);
  expect(before.indexOf("approach")).toBeGreaterThan(before.indexOf("work"));

  await publishAll(page);
  await page.goto("/tr");
  expect((await siteOrder(page)).filter((id) => id !== "photos")).toEqual(["hero", "approach", "work", "experience", "roots", "capabilities", "contact"].filter((id) => before.includes(id)));
  const menu = page.getByRole("navigation", { name: "Main" }).getByRole("link");
  const hrefs = await menu.evaluateAll((links) => links.map((link) => link.getAttribute("href")));
  expect(hrefs).toEqual(["/tr#approach", "/tr#work", "/tr#experience", "/tr#contact"]);
});

test("moves from the keyboard, also where the sections wrap into columns, and back to the first order", async ({ page }) => {
  await page.setViewportSize(VIEWPORTS.phone);
  await visit(page, `${PANEL}/home`);
  await expect(rows(page)).toHaveText(AFTER);
  expect(await overflowsSideways(page)).toBe(false);

  // two columns: down one row from "Yaklaşım" is two places on, so four places are two presses
  await handle(page, "Yaklaşım").focus();
  await page.keyboard.press("Space");
  await expect(page.getByText("Öğe tutuldu. Konum: 1 / 7.")).toBeAttached();
  await page.keyboard.press("ArrowDown");
  await expect(page.getByText("Konum: 3 / 7.", { exact: true })).toBeAttached();
  await page.keyboard.press("ArrowDown");
  await expect(page.getByText("Konum: 5 / 7.", { exact: true })).toBeAttached();
  await page.keyboard.press("Space");

  await expect(rows(page)).toHaveText(BEFORE);
  await save(page);
  await page.setViewportSize(VIEWPORTS.desktop); // "Yayınla" sits in the sidebar, which a phone hides
  await publishAll(page);
});
