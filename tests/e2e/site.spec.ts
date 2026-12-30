import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Browser, type Page } from "@playwright/test";
import { PANEL, refill, signIn, visit } from "./helpers";

/* The public site reading what the panel publishes, and the per-project case-study locks.
   The specs in this file build on each other (lock, unlock, remove), so they run in order. */

test.describe.configure({ mode: "serial" });

/** Text that only appears inside the Tovivu case study: never on a card, the locked page or elsewhere on the home page. */
const CASE_STUDY_ONLY = "02 · Alışkanlık";
const CASE_STUDY_ONLY_EN = "02 · Habit";

/** The password the lock tests put on a project of the test store. npm run panel:setup does not
    write one, so a fixed test value stands in when .env.test.local has none. */
function workPassword(): string {
  return process.env.PANEL_E2E_WORK_PASSWORD || "e2e-kilit-sifresi-2026";
}

/** A visitor with no cookies at all. */
async function visitor(browser: Browser): Promise<Page> {
  const context = await browser.newContext({ locale: "tr-TR" });
  return context.newPage();
}

/** The "Şifre koruması" card of the project editor. */
function passwordCard(page: Page) {
  return page.locator("section").filter({ has: page.getByRole("heading", { name: "Şifre koruması" }) });
}

async function setTovivuPassword(page: Page, password: string): Promise<void> {
  await visit(page, `${PANEL}/projects/tovivu?tab=general`);
  const card = passwordCard(page);
  await card.locator('input[type="password"]').fill(password);
  await card.getByRole("button", { name: /Şifreyi (kaydet|değiştir)/ }).click();
}

/** Addresses of the project cards on the home page, in the order shown. */
async function workLinks(page: Page): Promise<(string | null)[]> {
  return page.locator("#work").getByRole("link").evaluateAll((links) => links.map((link) => link.getAttribute("href")));
}

test.describe("the CareGarden case study", () => {
  test("opens with its title and the three people behind it", async ({ browser }) => {
    const guest = await visitor(browser);
    const response = await guest.goto("/en/work/caregarden");
    expect(response?.status()).toBe(200);
    await expect(guest.getByRole("heading", { level: 1 })).toHaveText("CareGarden.");
    // the team row of the hero: one tag per person
    await expect(guest.locator("h1 ~ dl").getByRole("listitem")).toHaveText(["Mert Can Bakır", "Tolgahan Özcan", "Mert Demirkıran"]);
    await guest.context().close();
  });

  test("is on the home page's work list, named by its cover and not a second time under it", async ({ browser }) => {
    const guest = await visitor(browser);
    await guest.goto("/en");
    await expect(guest.locator("#work").getByRole("link")).toHaveCount(4);
    expect(await workLinks(guest)).toEqual(["/en/work/tovivu", "/en/work/caregarden", "/en/work/uyar-global", "/en/work/swipix"]);

    // found by name: the link still says which project it opens
    const card = guest.locator("#work").getByRole("link", { name: /CareGarden/ });
    await expect(card).toHaveAttribute("href", "/en/work/caregarden");
    // the cover image carries the name: the card's own text has it once, for screen readers only, as under Tovivu's drawn cover
    await expect(card.getByText("CareGarden", { exact: true })).toHaveClass(/(^|\s)sr-only(\s|$)/);
    await guest.context().close();
  });

  test("shows its numbers at once to a visitor who asked for reduced motion", async ({ browser }) => {
    const context = await browser.newContext({ locale: "tr-TR", reducedMotion: "reduce" });
    const guest = await context.newPage();
    await guest.goto("/en/work/caregarden");
    // no count-up for this visitor: the numbers are below the fold and must not wait there at zero.
    // The shown digits are hidden from assistive tech, which reads the final value instead.
    const numbers = guest.getByRole("region", { name: "The project in numbers" }).locator("dd");
    await expect(numbers.locator("[aria-hidden]")).toHaveText(["3", "213", "40", "71"]);
    await expect(numbers.locator(".sr-only")).toHaveText(["3", "213", "40", "71"]);
    await context.close();
  });
});

test.describe("publishing to the site", () => {
  test("shows unpublished changes on every page and publishes them from the sidebar", async ({ page, browser }) => {
    await signIn(page);
    // start from a published state, so the count below is ours alone
    const sidebar = page.locator("aside");
    const publishAll = sidebar.getByRole("button", { name: "Yayınla", exact: true });
    if (await publishAll.isVisible()) {
      await publishAll.click();
      await expect(sidebar.getByText("Site güncel")).toBeVisible();
    }

    await visit(page, `${PANEL}/projects/caregarden?tab=general`);
    const summary = page.getByLabel("Özet", { exact: true });
    const original = await summary.inputValue();
    await summary.fill(`${original} Yayın kartı testi.`);
    await page.getByRole("button", { name: "Kaydet", exact: true }).click();
    await expect(page.getByText("Proje kaydedildi.")).toBeVisible();

    // the editor's own page now says the change is not live, and lists it
    await expect(sidebar.getByText("1 değişiklik yayında değil")).toBeVisible();
    await sidebar.getByRole("button", { name: "Neler değişti?" }).click();
    const dialog = page.getByRole("dialog", { name: "Yayınlanacak değişiklikler" });
    await expect(dialog.getByText("CareGarden · güncellendi")).toBeVisible();
    await dialog.getByRole("button", { name: "1 değişikliği yayınla" }).click();
    await expect(page.getByText("1 değişiklik yayınlandı. Site güncel.")).toBeVisible();
    await expect(sidebar.getByText("Site güncel")).toBeVisible();

    const guest = await visitor(browser);
    await guest.goto("/tr");
    await expect(guest.getByText(/Yayın kartı testi\./).first()).toBeAttached();

    // put the summary back; the card on the overview lists it too
    await page.getByLabel("Özet", { exact: true }).fill(original);
    await page.getByRole("button", { name: "Kaydet", exact: true }).click();
    // wait for the server to take the save (the first save's toast may still be on screen, so it proves nothing)
    await expect(sidebar.getByText("1 değişiklik yayında değil")).toBeVisible();
    await visit(page, PANEL);
    await sidebar.getByRole("button", { name: "Neler değişti?" }).click();
    await expect(page.getByRole("dialog", { name: "Yayınlanacak değişiklikler" }).getByText("CareGarden · güncellendi")).toBeVisible();
    await page.getByRole("dialog").getByRole("button", { name: "1 değişikliği yayınla" }).click();
    await expect(sidebar.getByText("Site güncel")).toBeVisible();
    await guest.context().close();
  });

  test("a section template goes from the panel to the case study, showing only the parts that are filled", async ({ page, browser }) => {
    await signIn(page);
    const sidebar = page.locator("aside");
    const publishAll = sidebar.getByRole("button", { name: "Yayınla", exact: true });
    const publish = async (): Promise<void> => {
      await publishAll.click();
      await expect(sidebar.getByText("Site güncel")).toBeVisible();
    };
    if (await publishAll.isVisible()) await publish();

    await visit(page, `${PANEL}/projects/caregarden?tab=case`);
    const sections = page.getByRole("tabpanel").getByRole("button", { name: /sırayı değiştirmek için sürükle$/ });
    await expect(sections.first()).toBeVisible();
    const before = await sections.count();
    const picker = page.getByRole("dialog", { name: "Bölüm ekle" });

    // a UX template, filled in part: a title and one entry under "Olmazsa olmaz"
    await page.getByRole("button", { name: "Bölüm ekle" }).click();
    await picker.getByRole("button", { name: /^UX yöntemleri/ }).click();
    await picker.getByText("Önceliklendirme (MoSCoW)", { exact: true }).dblclick();
    await expect(sections).toHaveCount(before + 1);
    await page.getByLabel("Başlık", { exact: true }).first().fill("Şablon testi kapsamı.");
    const blocks = page.getByRole("region", { name: "İçerik blokları" });
    await blocks.getByRole("button", { name: "Sütun 1: Olmazsa olmaz" }).click();
    // the column's own entries are named apart from the columns ("Öğe", not "Sütun")
    await blocks.getByLabel("Öğe 1 (Türkçe)", { exact: true }).fill("Şablon testi takvimi");
    await blocks.getByLabel("Öğe 1 (English)", { exact: true }).fill("Template test calendar");

    // a second template left empty
    await page.getByRole("button", { name: "Bölüm ekle" }).click();
    await picker.getByText("Empati haritası", { exact: true }).dblclick();
    await expect(sections).toHaveCount(before + 2);

    await page.getByRole("button", { name: "Kaydet", exact: true }).click();
    await expect(page.getByText("Proje kaydedildi.")).toBeVisible();
    await publish();

    const guest = await visitor(browser);
    await guest.goto("/tr/work/caregarden");
    const band = guest.getByRole("region", { name: "Şablon testi kapsamı." });
    await expect(band).toBeAttached();
    await expect(band.getByText("Önceliklendirme (MoSCoW)")).toBeAttached();
    await expect(band.getByText("Olmazsa olmaz")).toBeAttached();
    await expect(band.getByText("Şablon testi takvimi")).toBeAttached();
    // the columns nobody filled are left out, and so is the empty template
    await expect(band.getByText("Olmalı", { exact: true })).toHaveCount(0);
    await expect(band.getByText("Bu sürümde yok")).toHaveCount(0);
    await expect(guest.getByText("Empati haritası")).toHaveCount(0);
    await expect(guest.getByText("Söylüyor")).toHaveCount(0);

    // take both out again and publish, so the data is as it was
    for (const name of [/Empati haritası/, /Önceliklendirme \(MoSCoW\)/]) {
      await page.getByRole("tabpanel").getByRole("button", { name }).first().click();
      await page.getByRole("button", { name: "Bölümü sil" }).click();
      await page.getByRole("dialog").getByRole("button", { name: "Bölümü sil" }).click();
    }
    await expect(sections).toHaveCount(before);
    await page.getByRole("button", { name: "Kaydet", exact: true }).click();
    await expect(page.getByText("Proje kaydedildi.")).toBeVisible();
    await publish();
    await guest.reload();
    await expect(guest.getByRole("region", { name: "Şablon testi kapsamı." })).toHaveCount(0);
    await guest.context().close();
  });

  test("shows the code content until something is published, then the published copy", async ({ page, browser }) => {
    const guest = await visitor(browser);
    await guest.goto("/tr");
    const before = "Sağlık, B2B SaaS, lojistik ve e-ticarette web ve mobil ürünleri uçtan uca tasarlıyorum.";
    await expect(guest.getByText(before)).toBeVisible();

    await signIn(page);
    await visit(page, `${PANEL}/home`);
    await refill(page.getByLabel("Ana cümle", { exact: true }), "Panelden yayınlanan ana cümle.");
    await page.getByRole("button", { name: "Kaydet", exact: true }).click();
    await expect(page.getByText("Değişiklikler kaydedildi.")).toBeVisible();

    // saved, not published: the site has not changed
    await guest.reload();
    await expect(guest.getByText(before)).toBeVisible();

    await visit(page, PANEL);
    await page.getByRole("button", { name: "Değişiklikleri yayınla" }).click();
    await expect(page.getByText(/değişiklik yayınlandı\./)).toBeVisible();

    await guest.reload();
    await expect(guest.getByText("Panelden yayınlanan ana cümle.")).toBeVisible();
    await expect(guest.getByText(before)).toHaveCount(0);

    // put the original sentence back and publish again
    await visit(page, `${PANEL}/home`);
    await refill(page.getByLabel("Ana cümle", { exact: true }), before);
    await page.getByRole("button", { name: "Kaydet", exact: true }).click();
    await expect(page.getByText("Değişiklikler kaydedildi.")).toBeVisible();
    await visit(page, PANEL);
    await page.getByRole("button", { name: "Değişiklikleri yayınla" }).click();
    await expect(page.getByText(/değişiklik yayınlandı\./)).toBeVisible();
    await guest.reload();
    await expect(guest.getByText(before)).toBeVisible();
    await guest.context().close();
  });

  test("keeps archived projects off the site and puts a published one on it", async ({ page, browser }) => {
    const guest = await visitor(browser);
    await guest.goto("/tr");
    // the three published projects, in the panel's order; the five archived ones are not there
    await expect(guest.locator("#work").getByRole("link")).toHaveCount(4);
    expect(await workLinks(guest)).toEqual(["/tr/work/tovivu", "/tr/work/caregarden", "/tr/work/uyar-global", "/tr/work/swipix"]);
    expect((await guest.request.get("/tr/work/holacon")).status()).toBe(404);

    await signIn(page);
    await visit(page, `${PANEL}/projects`);
    await page.getByRole("button", { name: "Holacon: diğer işlemler" }).click();
    await page.getByRole("menuitem", { name: "Yeniden yayınla" }).click();
    await expect(page.getByText("Holacon yeniden yayında.")).toBeVisible();
    await visit(page, PANEL);
    await page.getByRole("button", { name: "Değişiklikleri yayınla" }).click();
    await expect(page.getByText(/değişiklik yayınlandı\./)).toBeVisible();

    await guest.reload();
    await expect(guest.locator("#work").getByRole("link")).toHaveCount(5);
    expect(await workLinks(guest)).toEqual(["/tr/work/tovivu", "/tr/work/caregarden", "/tr/work/uyar-global", "/tr/work/swipix", "/tr/work/holacon"]);
    expect((await guest.request.get("/tr/work/holacon")).status()).toBe(200);

    // back to the archive
    await visit(page, `${PANEL}/projects`);
    await page.getByRole("button", { name: "Holacon: diğer işlemler" }).click();
    await page.getByRole("menuitem", { name: "Arşive al" }).click();
    await expect(page.getByText("Holacon arşive alındı.")).toBeVisible();
    await visit(page, PANEL);
    await page.getByRole("button", { name: "Değişiklikleri yayınla" }).click();
    await expect(page.getByText(/değişiklik yayınlandı\./)).toBeVisible();
    await guest.reload();
    await expect(guest.locator("#work").getByRole("link")).toHaveCount(4);
    expect(await workLinks(guest)).toEqual(["/tr/work/tovivu", "/tr/work/caregarden", "/tr/work/uyar-global", "/tr/work/swipix"]);
    await guest.context().close();
  });
});

test.describe("case-study locks", () => {
  test("a case study without a password opens for everyone and is in the sitemap", async ({ browser }) => {
    const guest = await visitor(browser);
    await guest.goto("/tr/work/tovivu");
    await expect(guest.getByText(CASE_STUDY_ONLY).first()).toBeVisible();
    await expect(guest.locator('meta[name="robots"]')).toHaveAttribute("content", /index, follow/);
    expect(await (await guest.request.get("/sitemap.xml")).text()).toContain("/tr/work/tovivu");
    await guest.context().close();
  });

  test("the panel refuses a password that is too short", async ({ page }) => {
    await signIn(page);
    await setTovivuPassword(page, "abc");
    await expect(passwordCard(page).getByText("Şifre çok kısa.", { exact: false })).toBeVisible();
    await expect(passwordCard(page)).toContainText("Bu projede şifre yok");
  });

  test("setting a password in the panel locks the case study at once, without publishing", async ({ page, browser }) => {
    await signIn(page);
    await setTovivuPassword(page, workPassword());
    await expect(page.getByText("Şifre kaydedildi. Proje artık kilitli.")).toBeVisible();
    await expect(passwordCard(page)).toContainText("Bu proje şifreyle korunuyor");

    await visit(page, `${PANEL}/projects`);
    await expect(page.getByRole("table").locator("tbody tr").first()).toContainText("Şifreli");

    const guest = await visitor(browser);
    const response = await guest.goto("/tr/work/tovivu");
    expect(response?.status()).toBe(200);
    await expect(guest.getByRole("heading", { name: "Bu vaka çalışması kilitli." })).toBeVisible();
    await expect(guest.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
    // nothing of the case study is in the page a locked-out visitor receives
    expect(await guest.content()).not.toContain(CASE_STUDY_ONLY);
    expect(await (await guest.request.get("/tr/work/tovivu")).text()).not.toContain(CASE_STUDY_ONLY);
    expect(await (await guest.request.get("/tr")).text()).not.toContain(CASE_STUDY_ONLY);
    expect(await (await guest.request.get("/sitemap.xml")).text()).not.toContain("/work/tovivu");
    await guest.context().close();
  });

  test("the home page shows the locked cover and asks for the password", async ({ browser }) => {
    const guest = await visitor(browser);
    await guest.goto("/tr");
    const card = guest.locator("#work").getByRole("link").first();
    await card.scrollIntoViewIfNeeded();
    await card.hover();
    await expect(guest.getByText("Kilidi aç").first()).toBeVisible();

    await card.click();
    const dialog = guest.getByRole("dialog");
    await expect(dialog.getByRole("heading", { name: "Tovivu" })).toBeVisible();
    await expect(dialog.getByLabel("Şifre")).toBeFocused();

    await dialog.getByLabel("Şifre").fill("yanlis-sifre");
    await dialog.getByRole("button", { name: "Kilidi aç" }).click();
    await expect(dialog.getByText("Şifre yanlış. Yeniden deneyin.")).toBeVisible();
    await expect(guest.getByText(CASE_STUDY_ONLY)).toHaveCount(0);

    // the dialog and its error read in the dark theme too
    await guest.emulateMedia({ colorScheme: "dark" });
    await expect(guest.locator("html")).toHaveAttribute("data-theme", "dark");
    expect((await new AxeBuilder({ page: guest }).include("dialog[open]").withRules(["color-contrast"]).analyze()).violations).toEqual([]);
    await guest.emulateMedia({ colorScheme: "light" });

    // Escape closes the dialog and gives the focus back to the card
    await guest.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(card).toBeFocused();

    await card.click();
    await guest.getByRole("dialog").getByLabel("Şifre").fill(workPassword());
    await guest.getByRole("dialog").getByRole("button", { name: "Kilidi aç" }).click();
    await expect(guest.getByText(CASE_STUDY_ONLY).first()).toBeVisible();

    // the unlock is remembered: the page opens directly now
    await guest.goto("/tr/work/tovivu");
    await expect(guest.getByText(CASE_STUDY_ONLY).first()).toBeVisible();
    await guest.context().close();
  });

  test("the locked page unlocks in place with the right password", async ({ browser }) => {
    const guest = await visitor(browser);
    await guest.goto("/en/work/tovivu");
    await guest.getByLabel("Password").fill(workPassword());
    await guest.getByRole("button", { name: "Unlock" }).click();
    await expect(guest.getByText(CASE_STUDY_ONLY_EN).first()).toBeVisible();
    await guest.context().close();
  });

  test("changing the password makes an earlier unlock worthless, and removing it opens the case study", async ({ page, browser }) => {
    // a visitor who unlocked with the current password (the grant cookie is copied from an unlocked session)
    const guest = await visitor(browser);
    await guest.goto("/en/work/tovivu");
    await guest.getByLabel("Password").fill(workPassword());
    await guest.getByRole("button", { name: "Unlock" }).click();
    await expect(guest.getByText(CASE_STUDY_ONLY_EN).first()).toBeVisible();

    await signIn(page);
    await setTovivuPassword(page, `${workPassword()}-yeni`);
    await expect(page.getByText("Şifre değiştirildi. Eski şifre artık açmıyor.")).toBeVisible();

    await guest.reload();
    await expect(guest.getByRole("heading", { name: "This case study is locked." })).toBeVisible();

    await visit(page, `${PANEL}/projects/tovivu?tab=general`);
    await passwordCard(page).getByRole("button", { name: "Şifreyi kaldır" }).click();
    await page.getByRole("dialog").getByRole("button", { name: /kaldır/i }).click();
    await expect(page.getByText("Şifre kaldırıldı. Proje herkese açık.")).toBeVisible();

    await guest.reload();
    await expect(guest.getByText(CASE_STUDY_ONLY_EN).first()).toBeVisible();
    await guest.goto("/en");
    await expect(guest.getByText("Unlock")).toHaveCount(0);
    await guest.context().close();
  });

  test("locks a visitor out for a while after five wrong passwords", async ({ page, browser }) => {
    await signIn(page);
    await setTovivuPassword(page, workPassword());
    await expect(page.getByText("Şifre kaydedildi. Proje artık kilitli.")).toBeVisible();

    const guest = await visitor(browser);
    await guest.goto("/tr/work/tovivu");
    for (let attempt = 0; attempt < 5; attempt += 1) {
      await guest.getByLabel("Şifre").fill(`yanlis-${attempt}`);
      await guest.getByRole("button", { name: "Kilidi aç" }).click();
      await expect(guest.getByText("Şifre yanlış. Yeniden deneyin.")).toBeVisible();
    }
    await guest.getByLabel("Şifre").fill(workPassword());
    await guest.getByRole("button", { name: "Kilidi aç" }).click();
    await expect(guest.getByText(/Çok fazla deneme yapıldı\./)).toBeVisible();
    await expect(guest.getByText(CASE_STUDY_ONLY)).toHaveCount(0);
    await guest.context().close();
  });
});

test("a heading waiting to rise is out of sight altogether", async ({ page }) => {
  // no observer ever fires, so every heading stays in its waiting place
  await page.addInitScript(() => {
    window.IntersectionObserver = class {
      observe() {}
      unobserve() {}
      disconnect() {}
      takeRecords() {
        return [];
      }
    } as unknown as typeof IntersectionObserver;
  });
  await page.goto("/en");
  const heading = page.locator("#capabilities h2");
  await expect(heading.locator("span > span")).toHaveAttribute("style", /translateY/);
  // letters reach up to 0.12em above their line: any closer, their tips are a thin line at the mask's lower edge
  const gap = await heading.evaluate((h2) => {
    const mask = h2.querySelector("span")!;
    const clear = mask.firstElementChild!.getBoundingClientRect().top - mask.getBoundingClientRect().bottom;
    return clear / Number.parseFloat(getComputedStyle(h2).fontSize);
  });
  expect(gap).toBeGreaterThanOrEqual(0.11);
});
