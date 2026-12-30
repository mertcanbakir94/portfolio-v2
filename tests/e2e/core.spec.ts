import { expect, test, type Locator, type Page } from "@playwright/test";
import { collectErrors, credentials, fillSignIn, overflowsSideways, PANEL, reload, signIn, tabKey, VIEWPORTS } from "./helpers";

test.describe("sign-in", () => {
  test("sends a visitor without a session to the sign-in screen", async ({ page }) => {
    await page.goto(PANEL);
    await expect(page).toHaveURL(new RegExp(`${PANEL}/login$`));
    await expect(page.getByRole("heading", { level: 1, name: "Panele giriş yap" })).toBeVisible();
  });

  test("keeps protected pages closed without a session", async ({ page }) => {
    for (const path of ["/projects", "/home", "/experience", "/photos", "/media", "/translations", "/settings"]) {
      await page.goto(`${PANEL}${path}`);
      await expect(page, path).toHaveURL(new RegExp(`${PANEL}/login$`));
    }
  });

  test("asks for both fields before trying to sign in", async ({ page }) => {
    await page.goto(`${PANEL}/login`);
    await page.getByRole("button", { name: "Giriş yap" }).click();
    await expect(page.locator("form").getByRole("alert")).toHaveText("E-posta adresini ve şifreni gir.");
  });

  test("rejects a wrong password without saying which field was wrong", async ({ page }) => {
    await page.goto(`${PANEL}/login`);
    await fillSignIn(page, "someone-else@example.test", "not-the-password");
    await expect(page.locator("form").getByRole("alert")).toHaveText("E-posta ya da şifre hatalı.");
    await expect(page).toHaveURL(new RegExp(`${PANEL}/login$`));
  });

  test("blocks further attempts after five failures for the same address", async ({ page }) => {
    await page.goto(`${PANEL}/login`);
    for (let attempt = 0; attempt < 5; attempt += 1) {
      await fillSignIn(page, "locked-out@example.test", `wrong-${attempt}`);
      await expect(page.locator("form").getByRole("alert")).toHaveText("E-posta ya da şifre hatalı.");
    }
    await fillSignIn(page, "locked-out@example.test", "wrong-again");
    await expect(page.locator("form").getByRole("alert")).toContainText("Çok fazla deneme yapıldı.");
  });

  test("shows and hides the password on request", async ({ page }) => {
    await page.goto(`${PANEL}/login`);
    const password = page.locator('input[name="password"]');
    await password.fill("visible-check");
    await expect(password).toHaveAttribute("type", "password");
    await page.getByRole("button", { name: "Şifreyi göster" }).click();
    await expect(password).toHaveAttribute("type", "text");
    await page.getByRole("button", { name: "Şifreyi gizle" }).click();
    await expect(password).toHaveAttribute("type", "password");
  });

  test("explains how to reset the password when sign-in is local", async ({ page }) => {
    await page.goto(`${PANEL}/login`);
    await page.getByRole("button", { name: "Şifremi unuttum" }).click();
    await expect(page.getByText("npm run panel:setup")).toBeVisible();
  });

  test("signs the owner in and out again", async ({ page }) => {
    await signIn(page);
    await expect(page).toHaveURL(new RegExp(`${PANEL}$`));

    await page.getByRole("button", { name: "Hesap menüsü" }).click();
    await page.getByRole("menuitem", { name: "Çıkış yap" }).click();
    await expect(page).toHaveURL(new RegExp(`${PANEL}/login$`));

    await page.goto(PANEL);
    await expect(page).toHaveURL(new RegExp(`${PANEL}/login$`));
  });

  test("signing out ends a copied session too", async ({ page, context }) => {
    await signIn(page);
    const copied = (await context.cookies()).find((cookie) => cookie.name.endsWith("panel_session"));
    expect(copied).toBeDefined();

    await page.getByRole("button", { name: "Hesap menüsü" }).click();
    await page.getByRole("menuitem", { name: "Çıkış yap" }).click();
    await expect(page).toHaveURL(new RegExp(`${PANEL}/login$`));

    // Someone who had copied the cookie before the sign-out puts it back
    await context.addCookies([copied!]);
    await page.goto(PANEL);
    await expect(page).toHaveURL(new RegExp(`${PANEL}/login$`));
  });

  test("sends a signed-in owner away from the sign-in screen", async ({ page }) => {
    await signIn(page);
    await page.goto(`${PANEL}/login`);
    await expect(page).toHaveURL(new RegExp(`${PANEL}$`));
  });
});

/** Open the search with its shortcut. Pressed again until it opens: a page that is still coming to life misses the key, and pressing twice does no harm. */
async function openSearch(page: Page): Promise<Locator> {
  const dialog = page.getByRole("dialog", { name: "İçerikte ara" });
  await expect(async () => {
    await page.keyboard.press("ControlOrMeta+k");
    await expect(dialog).toBeVisible({ timeout: 1_000 });
  }).toPass({ timeout: 10_000 });
  return dialog;
}

test.describe("overview and chrome", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page);
  });

  test("shows the state of the seeded content", async ({ page }) => {
    const card = (label: string) => page.locator("section").filter({ has: page.getByRole("heading", { level: 3, name: label }) });
    // As on the site today: Tovivu, CareGarden, Uyar Global and Swipix are published, the five parked case studies are archived.
    await expect(card("Yayındaki proje").locator("p").first()).toHaveText("4");
    await expect(card("Arşivdeki proje").locator("p").first()).toHaveText("5");
    await expect(card("Arşivdeki proje")).toContainText("Dopinger");
    // Every published project ships with a designed image cover, so none is flagged.
    await expect(page.getByText(/projede kapak görseli yok/)).toHaveCount(0);
    await expect(page.getByRole("progressbar")).toHaveCount(4);
  });

  test("says how to connect Vercel when there is no access token for the visitor numbers", async ({ page }) => {
    const card = page.locator("section").filter({ has: page.getByRole("heading", { level: 2, name: "Ziyaretçiler" }) });
    await expect(card).toContainText("Vercel bağlantısı bekleniyor");
    await expect(card).toContainText("ANALYTICS_TOKEN");
  });

  test("fits the window without scrolling on desktop screens", async ({ page }) => {
    for (const size of [{ width: 1280, height: 720 }, VIEWPORTS.desktop, { width: 2560, height: 1320 }]) {
      await page.setViewportSize(size);
      const overflow = await page.evaluate(() => document.documentElement.scrollHeight - document.documentElement.clientHeight);
      expect(overflow, `${size.width}×${size.height}`).toBe(0);
      const cards = page.locator("main section");
      const bottom = await cards.last().evaluate((card) => card.getBoundingClientRect().bottom);
      expect(bottom, `${size.width}×${size.height}`).toBeLessThanOrEqual(size.height);
    }
  });

  test("floats the quick actions button in the bottom right corner, clear of the values under it", async ({ page }) => {
    const trigger = page.getByRole("button", { name: "Hızlı işlemler" });
    const progress = page.getByRole("progressbar").last();
    for (const size of [{ width: 1440, height: 800 }, VIEWPORTS.desktop, { width: 2560, height: 1320 }]) {
      await page.setViewportSize(size);
      const button = (await trigger.boundingBox())!;
      expect(size.width - (button.x + button.width), `${size.width}×${size.height}`).toBeLessThanOrEqual(32);
      expect(size.height - (button.y + button.height), `${size.width}×${size.height}`).toBeLessThanOrEqual(32);
      const bar = (await progress.boundingBox())!;
      expect(bar.x + bar.width <= button.x || bar.y + bar.height <= button.y, `${size.width}×${size.height}`).toBe(true);
    }
  });

  test("gathers the counts in one two-by-two card on phones, each cell opening its page", async ({ page }) => {
    await page.setViewportSize(VIEWPORTS.phone);
    const main = page.getByRole("main");
    const cell = (label: string) => page.locator("section").filter({ has: page.getByRole("heading", { level: 3, name: label }) });
    const [published, archived, translations, images] = await Promise.all(
      ["Yayındaki proje", "Arşivdeki proje", "Eksik çeviri", "Eksik görsel"].map(async (label) => (await cell(label).boundingBox())!),
    );
    expect(archived.y).toBe(published.y);
    expect(images.y).toBe(translations.y);
    expect(translations.x).toBe(published.x);
    expect(images.y + images.height - published.y).toBeLessThanOrEqual(180);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);

    await main.getByRole("link", { name: "Arşivdeki proje" }).click();
    await expect(page).toHaveURL(/\/projects\?status=archived/);
  });

  test("opens the quick actions around their button and closes them with Escape", async ({ page }) => {
    const trigger = page.getByRole("button", { name: "Hızlı işlemler" });
    const menu = page.getByRole("menu", { name: "Hızlı işlemler" });
    await trigger.click();
    await expect(menu.getByRole("menuitem")).toHaveCount(4);
    await expect(menu.getByRole("menuitem", { name: "Proje ekle" })).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(menu).toBeHidden();
    await expect(trigger).toBeFocused();

    await trigger.click();
    await menu.getByRole("menuitem", { name: "SEO ayarlarını aç" }).click();
    await expect(page).toHaveURL(new RegExp(`${PANEL}/settings\\?tab=seo`));
  });

  test("renders without console errors", async ({ page }) => {
    const errors = await collectErrors(page, async () => {
      await reload(page);
      await expect(page.getByRole("heading", { level: 1, name: "Genel bakış" })).toBeVisible();
    });
    expect(errors).toEqual([]);
  });

  test("switches the panel language and remembers it", async ({ page }) => {
    await page.getByRole("radiogroup", { name: "Panel dili" }).getByRole("radio", { name: "EN" }).click();
    await expect(page.getByRole("heading", { level: 1, name: "Overview" })).toBeVisible();
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await reload(page);
    await expect(page.getByRole("heading", { level: 1, name: "Overview" })).toBeVisible();

    await page.getByRole("radiogroup", { name: "Panel language" }).getByRole("radio", { name: "TR" }).click();
    await expect(page.getByRole("heading", { level: 1, name: "Genel bakış" })).toBeVisible();
  });

  test("switches to the dark theme and back", async ({ page }) => {
    await page.getByRole("button", { name: "Hesap menüsü" }).click();
    await page.getByRole("menuitem", { name: "Koyu tema" }).click();
    await expect(page.locator("html")).toHaveClass(/dark/);
    await expect(page.locator("body")).toHaveCSS("background-color", "rgb(23, 23, 23)");

    await page.getByRole("button", { name: "Hesap menüsü" }).click();
    await page.getByRole("menuitem", { name: "Açık tema" }).click();
    await expect(page.locator("html")).not.toHaveClass(/dark/);
  });

  test("closes the account menu with Escape and returns focus to its button", async ({ page }) => {
    const trigger = page.getByRole("button", { name: "Hesap menüsü" });
    await trigger.click();
    await expect(page.getByRole("menu")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("menu")).toBeHidden();
    await expect(trigger).toBeFocused();
  });

  test("finds a project from the keyboard and opens it", async ({ page }) => {
    const dialog = await openSearch(page);
    await dialog.getByRole("combobox").fill("sipsak");
    await expect(dialog.getByRole("option", { name: /Şipşak Kurye/ })).toHaveAttribute("aria-selected", "true");
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(new RegExp(`${PANEL}/projects/sipsak-kurye`));
  });

  test("moves through results with the arrow keys and lists recent items", async ({ page }) => {
    const dialog = await openSearch(page);
    const options = dialog.getByRole("option");
    await expect(options.first()).toHaveAttribute("aria-selected", "true");
    await page.keyboard.press("ArrowDown");
    await expect(options.nth(1)).toHaveAttribute("aria-selected", "true");
    await page.keyboard.press("ArrowUp");
    await page.keyboard.press("ArrowUp");
    await expect(options.last()).toHaveAttribute("aria-selected", "true");

    await dialog.getByRole("combobox").fill("sipsak");
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(new RegExp(`${PANEL}/projects/sipsak-kurye`));

    const recent = (await openSearch(page)).getByRole("group", { name: "Son açılanlar" });
    await expect(recent.getByRole("option", { name: /Şipşak Kurye/ })).toBeVisible();
  });

  test("shows a tooltip on an icon button from the keyboard and hides it with Escape", async ({ page, browserName }) => {
    await page.goto(`${PANEL}/home?section=approach`); // the stats sit in the approach card
    const button = page.getByRole("button", { name: "1. sayıyı sil" });
    await button.focus();
    await page.keyboard.press(tabKey(browserName, true));
    await page.keyboard.press(tabKey(browserName));
    await expect(button).toBeFocused();
    await expect(page.locator("[role=tooltip]")).toHaveText("1. sayıyı sil");
    await page.keyboard.press("Escape");
    await expect(page.locator("[role=tooltip]")).toHaveCount(0);
  });

  test("says so when a search has no result", async ({ page }) => {
    await page.getByRole("button", { name: /İçerikte ara/ }).click();
    await page.getByRole("dialog", { name: "İçerikte ara" }).getByRole("combobox").fill("zzzz-yok");
    await expect(page.getByText("Sonuç bulunamadı.")).toBeVisible();
  });

  test("marks the current page in the menu and reaches every page", async ({ page }) => {
    const nav = page.getByRole("navigation", { name: "Panel menüsü" });
    await expect(nav.getByRole("link", { name: /Genel bakış/ })).toHaveAttribute("aria-current", "page");
    const pages: [string, string][] = [
      ["Projeler", "Projeler"],
      ["Anasayfa", "Anasayfa"],
      ["Deneyim", "Deneyim"],
      ["Medya", "Medya"],
      ["Çeviriler", "Çeviriler"],
      ["SEO ve ayarlar", "SEO ve ayarlar"],
    ];
    for (const [link, heading] of pages) {
      await nav.getByRole("link", { name: new RegExp(`^${link}`) }).click();
      await expect(page.getByRole("heading", { level: 1, name: heading })).toBeVisible();
      await expect(nav.getByRole("link", { name: new RegExp(`^${link}`) })).toHaveAttribute("aria-current", "page");
    }
  });

  test("opens the menu as a drawer on a phone and never scrolls sideways", async ({ page }) => {
    await page.setViewportSize(VIEWPORTS.phone);
    await expect(page.getByRole("navigation", { name: "Panel menüsü" })).toBeHidden();
    expect(await overflowsSideways(page)).toBe(false);

    await page.getByRole("button", { name: "Menüyü aç" }).click();
    await expect(page.getByRole("navigation", { name: "Panel menüsü" })).toBeVisible();
    await page.getByRole("navigation", { name: "Panel menüsü" }).getByRole("link", { name: /^Projeler/ }).click();
    await expect(page.getByRole("heading", { level: 1, name: "Projeler" })).toBeVisible();
    await expect(page.getByRole("navigation", { name: "Panel menüsü" })).toBeHidden();
  });

  for (const [name, size] of Object.entries(VIEWPORTS)) {
    test(`fits a ${name} screen without sideways scrolling`, async ({ page }) => {
      await page.setViewportSize(size);
      await reload(page);
      await expect(page.getByRole("heading", { level: 1, name: "Genel bakış" })).toBeVisible();
      expect(await overflowsSideways(page)).toBe(false);
    });
  }
});

test.describe("routing", () => {
  test("serves the panel from the root of the panel host", async ({ page, baseURL }) => {
    const port = new URL(baseURL ?? "http://localhost:3210").port;
    await page.goto(`http://panel.localhost:${port}/`);
    await expect(page).toHaveURL(`http://panel.localhost:${port}/login`);
    await expect(page.getByRole("heading", { level: 1, name: "Panele giriş yap" })).toBeVisible();

    const { email, password } = credentials();
    await fillSignIn(page, email, password);
    await expect(page).toHaveURL(`http://panel.localhost:${port}/`);
    await page.getByRole("navigation", { name: "Panel menüsü" }).getByRole("link", { name: /^Projeler/ }).click();
    await expect(page).toHaveURL(`http://panel.localhost:${port}/projects`);
  });

  test("redirects /panel paths on the panel host to the short form", async ({ page, baseURL }) => {
    const port = new URL(baseURL ?? "http://localhost:3210").port;
    await page.goto(`http://panel.localhost:${port}/panel/login`);
    await expect(page).toHaveURL(`http://panel.localhost:${port}/login`);
  });

  test("keeps the public site working beside the panel", async ({ page }) => {
    for (const locale of ["en", "tr"]) {
      const response = await page.goto(`/${locale}`);
      expect(response?.status(), locale).toBe(200);
      await expect(page.locator("h1").first()).toBeVisible();
      await expect(page.locator("html")).toHaveAttribute("lang", locale);
    }
    const caseStudy = await page.goto("/en/work/tovivu");
    expect(caseStudy?.status()).toBe(200);
  });

  test("tells search engines not to index the panel", async ({ page }) => {
    await page.goto(`${PANEL}/login`);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  });
});
