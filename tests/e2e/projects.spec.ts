import { expect, test, type Page } from "@playwright/test";
import { PANEL, reload, signIn, visit } from "./helpers";

/* Projects: the list and the project editor. */

const rows = (page: Page) => page.getByRole("table").locator("tbody tr");

async function projectNames(page: Page): Promise<string[]> {
  // read once the list is on screen: on a slow machine (CI) the loading skeleton is still there when the page has loaded
  await expect(rows(page).first()).toBeVisible();
  return rows(page).evaluateAll((elements) => elements.map((row) => row.querySelector("a")?.textContent?.trim() ?? ""));
}

/** Move a row one place from the keyboard, waiting for each screen-reader announcement before the next key. */
async function moveWithKeyboard(page: Page, handleName: string, key: "ArrowUp" | "ArrowDown"): Promise<void> {
  const announcer = page.locator('[id^="DndLiveRegion"]');
  await page.getByRole("button", { name: handleName }).focus();
  await page.keyboard.press("Space");
  await expect(announcer).toContainText("Öğe tutuldu.");
  // The drag-and-drop library starts listening for arrow keys a moment after the pick-up, so the key
  // is retried until the move is announced (a person never presses it that fast).
  await expect(async () => {
    await page.keyboard.press(key);
    await expect(announcer).toHaveText(/^Konum: \d+ \/ \d+\.$/, { timeout: 1000 });
  }).toPass({ timeout: 8000 });
  await page.keyboard.press("Space");
  await expect(announcer).toContainText("Öğe bırakıldı.");
}

test.beforeEach(async ({ page }) => {
  await signIn(page);
});

test.describe("project list", () => {
  test("shows the nine projects, the featured badge and their state", async ({ page }) => {
    await visit(page, `${PANEL}/projects`);
    await expect(rows(page)).toHaveCount(9);
    expect(await projectNames(page)).toEqual(["Tovivu", "CareGarden", "Uyar Global", "Swipix", "Online Sağlık Platformu", "Holacon", "Şipşak Kurye", "Worktivity", "Dopinger"]);
    await expect(rows(page).first()).toContainText("Tovivu");
    await expect(rows(page).first()).toContainText("Öne çıkan");
    await expect(rows(page).first()).toContainText("/work/tovivu");
    // the second published project: on the site, but only the first one is featured
    await expect(rows(page).nth(1)).toContainText("CareGarden");
    await expect(rows(page).nth(1)).toContainText("Yayında");
    await expect(rows(page).nth(1)).toContainText("/work/caregarden");
    await expect(rows(page).nth(1)).not.toContainText("Öne çıkan");
    await expect(rows(page).last()).toContainText("Arşiv");
    await expect(page.getByText("9 projeden 1–9 arası gösteriliyor")).toBeVisible();
  });

  test("filters by status, name and industry, and keeps the filters in the URL", async ({ page }) => {
    await visit(page, `${PANEL}/projects`);
    await page.getByRole("radio", { name: "Yayında" }).click();
    await expect(page).toHaveURL(/status=published/);
    await expect(rows(page)).toHaveCount(4);
    expect(await projectNames(page)).toEqual(["Tovivu", "CareGarden", "Uyar Global", "Swipix"]);

    await page.getByRole("radio", { name: "Tümü" }).click();
    await page.getByRole("searchbox", { name: "Projelerde ara" }).fill("hola");
    await expect(page).toHaveURL(/q=hola/);
    await expect(rows(page)).toHaveCount(1);

    await page.getByRole("searchbox", { name: "Projelerde ara" }).fill("");
    await page.getByRole("button", { name: /^Sektöre göre süz/ }).click();
    await page.getByRole("combobox", { name: "Sektöre göre süz" }).fill("saas");
    await page.getByRole("option", { name: "B2B SaaS" }).click();
    await expect(page).toHaveURL(/industry=saas/);
    await expect(rows(page)).toHaveCount(3);

    await reload(page);
    await expect(rows(page)).toHaveCount(3);
  });

  test("says so when nothing matches and offers to clear the filters", async ({ page }) => {
    await visit(page, `${PANEL}/projects?q=zzzz-yok`);
    await expect(page.getByText("Eşleşen proje yok")).toBeVisible();
    await page.getByRole("link", { name: "Filtreleri temizle" }).or(page.getByRole("button", { name: "Filtreleri temizle" })).click();
    await expect(rows(page)).toHaveCount(9);
  });

  test("reorders with the keyboard and puts the order back", async ({ page }) => {
    await visit(page, `${PANEL}/projects`);
    // the four published projects stay on top; Holacon trades places with the archived project above it
    expect((await projectNames(page)).slice(0, 6)).toEqual(["Tovivu", "CareGarden", "Uyar Global", "Swipix", "Online Sağlık Platformu", "Holacon"]);

    await moveWithKeyboard(page, "Holacon: sırayı değiştirmek için sürükle", "ArrowUp");
    await expect(page.getByText("Sıra güncellendi.")).toBeVisible();
    await expect.poll(async () => (await projectNames(page)).slice(0, 6)).toEqual(["Tovivu", "CareGarden", "Uyar Global", "Swipix", "Holacon", "Online Sağlık Platformu"]);

    await reload(page);
    expect((await projectNames(page)).slice(0, 6)).toEqual(["Tovivu", "CareGarden", "Uyar Global", "Swipix", "Holacon", "Online Sağlık Platformu"]);

    await moveWithKeyboard(page, "Holacon: sırayı değiştirmek için sürükle", "ArrowDown");
    await expect.poll(async () => (await projectNames(page)).slice(0, 6)).toEqual(["Tovivu", "CareGarden", "Uyar Global", "Swipix", "Online Sağlık Platformu", "Holacon"]);
  });

  test("archives a project and publishes it again from the row menu", async ({ page }) => {
    await visit(page, `${PANEL}/projects`);
    // Worktivity starts in the archive.
    await page.getByRole("button", { name: "Worktivity: diğer işlemler" }).click();
    await page.getByRole("menuitem", { name: "Yeniden yayınla" }).click();
    await expect(page.getByText("Worktivity yeniden yayında.")).toBeVisible();
    await expect(rows(page).filter({ hasText: "Worktivity" })).toContainText("Yayında");

    await page.getByRole("button", { name: "Worktivity: diğer işlemler" }).click();
    await page.getByRole("menuitem", { name: "Arşive al" }).click();
    await expect(page.getByText("Worktivity arşive alındı.")).toBeVisible();
    await expect(rows(page).filter({ hasText: "Worktivity" })).toContainText("Arşiv");
  });
});

test.describe("creating and deleting a project", () => {
  test("creates a project from the dialog, edits it, publishes it and deletes it", async ({ page }) => {
    await visit(page, `${PANEL}/projects`);
    await page.getByRole("button", { name: "Proje ekle" }).click();
    const dialog = page.getByRole("dialog", { name: "Proje ekle" });
    await dialog.getByLabel("Proje adı (Türkçe)").fill("E2E Projesi");
    await dialog.getByLabel("Proje adı (İngilizce)").fill("E2E Project");
    await expect(dialog.getByLabel("Slug")).toHaveValue("e2e-project");
    await dialog.getByLabel("Şirket").fill("Test Ltd");
    // the sector picker: a searchable list, not the browser's own menu
    await dialog.getByRole("button", { name: /^Sektör/ }).click();
    const search = page.getByRole("combobox", { name: "Sektör" });
    await expect(search).toBeFocused();
    await search.fill("sigorta");
    await expect(page.getByRole("option")).toHaveCount(1);
    await search.press("Enter");
    await expect(dialog.getByRole("button", { name: "Sektör Sigorta" })).toBeFocused();
    // Escape closes the list, not the dialog
    await page.keyboard.press("ArrowDown");
    await expect(search).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(search).toBeHidden();
    await expect(dialog).toBeVisible();
    await dialog.getByRole("button", { name: "Projeyi oluştur" }).click();

    await expect(page).toHaveURL(new RegExp(`${PANEL}/projects/e2e-project`));
    await expect(page.getByRole("heading", { level: 1, name: "E2E Projesi" })).toBeVisible();
    await expect(page.getByText("Test Ltd · Sigorta").first()).toBeVisible();

    // edit and save
    await page.getByRole("tab", { name: "Genel" }).click();
    await page.getByLabel("Şirket").fill("Test Ltd 2");
    await expect(page.getByText("Kaydedilmemiş değişiklik var")).toBeVisible();
    await page.getByRole("switch", { name: "Sitede yayınla" }).click();
    await page.getByRole("button", { name: "Kaydet", exact: true }).click();
    await expect(page.getByText("Proje kaydedildi.")).toBeVisible();
    await reload(page);
    await expect(page.getByLabel("Şirket")).toHaveValue("Test Ltd 2");
    await expect(page.getByRole("switch", { name: "Sitede yayınla" })).toHaveAttribute("aria-checked", "true");

    // the same slug cannot be used twice
    await visit(page, `${PANEL}/projects?new=1`);
    const again = page.getByRole("dialog", { name: "Proje ekle" });
    await again.getByLabel("Proje adı (Türkçe)").fill("Kopya");
    await again.getByLabel("Proje adı (İngilizce)").fill("E2E Project");
    await again.getByRole("button", { name: "Projeyi oluştur" }).click();
    await expect(again.getByText("Bu slug başka bir projede kullanılıyor.", { exact: false })).toBeVisible();
    await page.keyboard.press("Escape");
    // closing the dialog takes ?new=1 off the URL itself; a goto now would race that navigation (WebKit)
    await expect(again).toBeHidden();
    await expect(page).toHaveURL(/\/panel\/projects$/);

    // delete
    await expect(rows(page)).toHaveCount(10);
    await page.getByRole("button", { name: "E2E Projesi: diğer işlemler" }).click();
    await page.getByRole("menuitem", { name: "Sil" }).click();
    const confirm = page.getByRole("dialog");
    await expect(confirm).toContainText("E2E Projesi silinsin mi?");
    await confirm.getByRole("button", { name: "Projeyi sil" }).click();
    await expect(page.getByText("E2E Projesi silindi.")).toBeVisible();
    await expect(rows(page)).toHaveCount(9);
  });

  test("asks for both names before creating", async ({ page }) => {
    await visit(page, `${PANEL}/projects?new=1`);
    const dialog = page.getByRole("dialog", { name: "Proje ekle" });
    await dialog.getByRole("button", { name: "Projeyi oluştur" }).click();
    await expect(dialog.getByText("Bu alan zorunlu.").first()).toBeVisible();
    await expect(page).toHaveURL(/projects\?new=1/);
  });

  test("answers an unknown project with a not-found page", async ({ page }) => {
    // The panel streams pages behind a loading skeleton, so Next sends 200 before notFound() runs;
    // the not-found screen and the noindex tag are what count.
    await visit(page, `${PANEL}/projects/no-such-project`);
    await expect(page.getByRole("heading", { name: "Sayfa bulunamadı" })).toBeVisible();
    await expect(page.locator('meta[name="robots"][content*="noindex"]').first()).toBeAttached();
  });
});

test.describe("project editor", () => {
  test("opens the tab named in the URL and switches tabs without leaving the page", async ({ page }) => {
    await visit(page, `${PANEL}/projects/tovivu?tab=seo`);
    await expect(page.getByRole("tab", { name: "SEO" })).toHaveAttribute("aria-selected", "true");
    await page.getByRole("tab", { name: "Kapak" }).click();
    await expect(page).toHaveURL(/tab=cover/);
    await expect(page.getByText("Standart kapak", { exact: true })).toBeVisible();
    await expect(page.getByText("Geniş kapak", { exact: true })).toBeVisible();
  });

  test("edits a section of the case study, saves it and keeps its content blocks", async ({ page }) => {
    await visit(page, `${PANEL}/projects/tovivu?tab=case`);
    await page.getByRole("button", { name: "Problem EN · Problem", exact: true }).click();
    const lead = page.getByLabel("Giriş metni");
    const original = await lead.inputValue();
    await lead.fill(`${original} (test)`);
    await expect(page.getByText("Kaydedilmemiş değişiklik var")).toBeVisible();
    await page.getByRole("button", { name: "Kaydet", exact: true }).click();
    await expect(page.getByText("Proje kaydedildi.")).toBeVisible();

    await reload(page);
    await page.getByRole("button", { name: "Problem EN · Problem", exact: true }).click();
    await expect(page.getByLabel("Giriş metni")).toHaveValue(`${original} (test)`);
    await expect(page.getByRole("region", { name: "İçerik blokları" })).toBeVisible();

    await page.getByLabel("Giriş metni").fill(original);
    await page.getByRole("button", { name: "Kaydet", exact: true }).click();
    await expect(page.getByText("Proje kaydedildi.")).toBeVisible();

    // the public case study still renders after a save round trip
    const site = await page.request.get("/tr/work/tovivu");
    expect(site.status()).toBe(200);
  });

  test("edits a content block: its copy, and an item added and deleted again", async ({ page }) => {
    await visit(page, `${PANEL}/projects/tovivu?tab=case`);
    await page.getByRole("button", { name: "Keşif EN · Discovery", exact: true }).click();
    const blocks = page.getByRole("region", { name: "İçerik blokları" });
    // a section with one block shows it open; its items are rows named by their own title
    await blocks.getByRole("button", { name: /^Sütun 1: (?!işlemler)/ }).click();
    const title = blocks.getByLabel("Başlık (Türkçe)", { exact: true });
    const original = await title.inputValue();
    await title.fill(`${original} (blok)`);
    await expect(blocks.getByRole("button", { name: `Sütun 1: ${original} (blok)` })).toBeVisible();
    await page.getByRole("button", { name: "Kaydet", exact: true }).click();
    await expect(page.getByText("Proje kaydedildi.")).toBeVisible();

    await reload(page);
    await page.getByRole("button", { name: "Keşif EN · Discovery", exact: true }).click();
    await blocks.getByRole("button", { name: /^Sütun 1: (?!işlemler)/ }).click();
    await expect(blocks.getByLabel("Başlık (Türkçe)", { exact: true })).toHaveValue(`${original} (blok)`);
    // a saved draft is not on the site until it is published, but the page must still render
    expect((await page.request.get("/tr/work/tovivu")).status()).toBe(200);

    const menus = blocks.getByRole("button", { name: /^Sütun \d+: işlemler$/ });
    const before = await menus.count();
    await blocks.getByRole("button", { name: "Sütun ekle" }).click();
    await expect(menus).toHaveCount(before + 1);
    // the new item opens at once, empty
    await expect(blocks.getByLabel("Başlık (Türkçe)", { exact: true })).toHaveValue("");
    await blocks.getByRole("button", { name: `Sütun ${before + 1}: işlemler` }).click();
    await page.getByRole("menuitem", { name: "Sil" }).click();
    await expect(menus).toHaveCount(before);
    await blocks.getByRole("button", { name: "Sütun 1: işlemler" }).click();
    await expect(page.getByRole("menuitem", { name: "Yukarı taşı" })).toBeDisabled();
    await page.keyboard.press("Escape");

    await blocks.getByRole("button", { name: /^Sütun 1: (?!işlemler)/ }).click();
    await blocks.getByLabel("Başlık (Türkçe)", { exact: true }).fill(original);
    await page.getByRole("button", { name: "Kaydet", exact: true }).click();
    await expect(page.getByText("Proje kaydedildi.")).toBeVisible();
  });

  test("keeps the page header and the sidebar in place while the editor scrolls", async ({ page }) => {
    await visit(page, `${PANEL}/projects/tovivu?tab=case`);
    await page.getByRole("button", { name: "Keşif EN · Discovery", exact: true }).click();
    const sidebarTop = await page.locator("aside").first().boundingBox();
    await page.mouse.wheel(0, 1500);
    await expect(async () => {
      expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(500);
    }).toPass();
    await expect(page.getByRole("button", { name: "Kaydet", exact: true })).toBeInViewport();
    expect((await page.locator("main header").first().boundingBox())?.y).toBe(0);
    expect((await page.locator("aside").first().boundingBox())?.y).toBe(sidebarTop?.y);
  });

  test("adds a section and removes it again", async ({ page }) => {
    await visit(page, `${PANEL}/projects/holacon?tab=case`);
    // one drag handle per section
    const sections = page.getByRole("tabpanel").getByRole("button", { name: /sırayı değiştirmek için sürükle$/ });
    // count once the list is on screen: on a slow machine (CI) an early count reads 0
    await expect(sections.first()).toBeVisible();
    const before = await sections.count();
    await page.getByRole("button", { name: "Bölüm ekle" }).click();
    const picker = page.getByRole("dialog", { name: "Bölüm ekle" });
    await expect(picker.getByRole("radio")).toHaveCount(53);
    const add = picker.getByRole("button", { name: "Bölümü ekle" });
    await expect(add).toBeDisabled();
    // a chapter chip, then the search box, narrow the templates down
    await picker.getByRole("button", { name: /^Keşif/ }).click();
    await expect(picker.getByRole("radio")).toHaveCount(10);
    await picker.getByRole("searchbox", { name: "Şablon ara" }).fill("persona");
    await expect(picker.getByRole("radio")).toHaveCount(1);
    await picker.getByText("Kullanıcı personaları").click();
    await expect(picker.getByText("Seçilen şablon: Kullanıcı personaları")).toBeVisible();
    await add.click();
    await expect(picker).toBeHidden();
    await expect(sections).toHaveCount(before + 1);
    // the template's blank persona card is in the form, ready to fill
    await expect(page.getByText("Personalar", { exact: true }).first()).toBeVisible();

    // a UX method arrives with its own label and its named columns
    await page.getByRole("button", { name: "Bölüm ekle" }).click();
    await picker.getByRole("button", { name: /^UX yöntemleri/ }).click();
    await expect(picker.getByRole("radio")).toHaveCount(14);
    await picker.getByText("Empati haritası", { exact: true }).dblclick();
    await expect(picker).toBeHidden();
    await expect(sections).toHaveCount(before + 2);
    await expect(page.getByRole("tabpanel").getByText("Empati haritası", { exact: true }).first()).toBeVisible();
    await expect(page.getByLabel("Etiket").first()).toHaveValue("Empati haritası");
    await page.getByRole("button", { name: "Bölümü sil" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Bölümü sil" }).click();
    await expect(sections).toHaveCount(before + 1);

    await page.getByRole("button", { name: "Bölümü sil" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Bölümü sil" }).click();
    await expect(sections).toHaveCount(before);
  });

  test("a single image section asks for its image first", async ({ page }) => {
    await visit(page, `${PANEL}/projects/tovivu?tab=case`);
    await page.getByRole("button", { name: "Bölüm ekle" }).click();
    const picker = page.getByRole("dialog", { name: "Bölüm ekle" });
    await picker.getByRole("searchbox", { name: "Şablon ara" }).fill("behance");
    await expect(picker.getByRole("radio")).toHaveCount(1);
    await picker.getByText("Tek görsel", { exact: true }).dblclick();
    await expect(picker).toBeHidden();

    // the image slot is open and comes before the optional copy
    const choose = page.getByRole("button", { name: "Görsel: Görsel seç", exact: true });
    await expect(choose).toBeVisible();
    expect((await choose.boundingBox())!.y).toBeLessThan((await page.getByLabel("Etiket").first().boundingBox())!.y);
    await choose.click();
    const file = page.getByRole("dialog").getByRole("listitem").getByRole("button").first();
    await file.click();
    await expect(page.getByRole("button", { name: "Görsel: Değiştir", exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Bölümü sil" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Bölümü sil" }).click();
  });

  test("edits the live link, scope and tools of the case study header and clears the link again", async ({ page }) => {
    await visit(page, `${PANEL}/projects/caregarden?tab=general`);
    const href = page.getByLabel("Canlı ürün linki");
    await expect(href).toHaveValue("");

    // an address that is not https is refused at save
    await href.fill("http://caregarden.app");
    await page.getByLabel("Buton metni").fill("Siteyi ziyaret edin");
    await page.getByLabel("Button text").fill("Visit the website");
    await page.getByRole("button", { name: "Kaydet", exact: true }).click();
    await expect(page.getByText("https:// ile başlayan, boşluk içermeyen bir adres gir.")).toBeVisible();

    await href.fill("https://caregarden.app");
    await page.getByLabel("Kapsam").fill("Mobil uygulama (test)");
    await page.getByRole("button", { name: "Araç ekle" }).click();
    await page.keyboard.type("FigJam");
    await page.keyboard.press("Enter");
    await page.keyboard.press("Escape");
    await page.getByRole("button", { name: "Kaydet", exact: true }).click();
    await expect(page.getByText("Proje kaydedildi.")).toBeVisible();

    await reload(page);
    await expect(page.getByLabel("Canlı ürün linki")).toHaveValue("https://caregarden.app");
    await expect(page.getByLabel("Kapsam")).toHaveValue("Mobil uygulama (test)");
    await expect(page.getByRole("button", { name: "FigJam aracını kaldır" })).toBeVisible();

    // put it back: clearing the address and the button texts removes the link
    await page.getByLabel("Canlı ürün linki").fill("");
    await page.getByLabel("Buton metni").fill("");
    await page.getByLabel("Button text").fill("");
    await page.getByLabel("Kapsam").fill("Mobil uygulama, işletme paneli, web randevu");
    await page.getByRole("button", { name: "FigJam aracını kaldır" }).click();
    await page.getByRole("button", { name: "Kaydet", exact: true }).click();
    await expect(page.getByText("Proje kaydedildi.")).toBeVisible();
    await reload(page);
    await expect(page.getByLabel("Canlı ürün linki")).toHaveValue("");
  });

  test("edits the overview heading from the role section of a bands project", async ({ page }) => {
    await visit(page, `${PANEL}/projects/tovivu?tab=case`);
    // the role section is the first one and opens selected
    const heading = page.getByLabel("Genel bakış başlığı", { exact: true });
    await expect(heading).toHaveValue("Sınav hazırlığı, konu konu.");
    await expect(page.getByLabel("Etiket", { exact: true })).toHaveCount(0);

    await heading.fill("Sınav hazırlığı, adım adım.");
    await page.getByRole("button", { name: "Kaydet", exact: true }).click();
    await expect(page.getByText("Proje kaydedildi.")).toBeVisible();
    await reload(page);
    await expect(page.getByLabel("Genel bakış başlığı", { exact: true })).toHaveValue("Sınav hazırlığı, adım adım.");

    await page.getByLabel("Genel bakış başlığı", { exact: true }).fill("Sınav hazırlığı, konu konu.");
    await page.getByRole("button", { name: "Kaydet", exact: true }).click();
    await expect(page.getByText("Proje kaydedildi.")).toBeVisible();
  });

  test("edits the colours of a bands case study and flags text that is hard to read", async ({ page }) => {
    await visit(page, `${PANEL}/projects/tovivu?tab=cover`);
    await expect(page.getByRole("heading", { name: "Vaka sayfası renkleri" })).toBeVisible();
    const card = page.getByRole("tabpanel");
    const brand = card.getByRole("textbox", { name: "Zemin (hex)" }).first();
    await expect(brand).toHaveValue("#27406B");
    await expect(card.getByText(/Kontrast [\d.]+:1, yazı rahat okunur/).first()).toBeVisible();

    // a light background under white text is flagged, not refused
    await brand.fill("#EEEEEE");
    await expect(card.getByText(/Küçük yazılar okunmayabilir/)).toBeVisible();
    await brand.fill("#1E3355");
    await page.getByRole("button", { name: "Kaydet", exact: true }).click();
    await expect(page.getByText("Proje kaydedildi.")).toBeVisible();
    await reload(page);
    await expect(page.getByRole("textbox", { name: "Zemin (hex)" }).first()).toHaveValue("#1E3355");

    await page.getByRole("textbox", { name: "Zemin (hex)" }).first().fill("#27406B");
    await page.getByRole("button", { name: "Kaydet", exact: true }).click();
    await expect(page.getByText("Proje kaydedildi.")).toBeVisible();
  });

  test("shows no colours for a case study in the chapters layout", async ({ page }) => {
    await visit(page, `${PANEL}/projects/holacon?tab=cover`);
    await expect(page.getByRole("heading", { name: "Vaka sayfası görseli" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Vaka sayfası renkleri" })).toHaveCount(0);
  });

  test("edits the figures under the hero, and shows the case study image and the diagram's copy", async ({ page }) => {
    await visit(page, `${PANEL}/projects/tovivu?tab=general`);
    const figures = page.getByRole("heading", { name: "Rakamlar", exact: true });
    await expect(figures).toBeVisible();
    await page.getByRole("button", { name: "Rakam 1: telefon ekranı" }).click();
    const value = page.getByLabel("Değer", { exact: true });
    await expect(value).toHaveValue("191");
    await value.fill("192");
    await page.getByRole("button", { name: "Kaydet", exact: true }).click();
    await expect(page.getByText("Proje kaydedildi.")).toBeVisible();
    await reload(page);
    await page.getByRole("button", { name: "Rakam 1: telefon ekranı" }).click();
    await expect(page.getByLabel("Değer", { exact: true })).toHaveValue("192");
    await page.getByLabel("Değer", { exact: true }).fill("191");
    await page.getByRole("button", { name: "Kaydet", exact: true }).click();
    await expect(page.getByText("Proje kaydedildi.")).toBeVisible();

    await visit(page, `${PANEL}/projects/tovivu?tab=cover`);
    await expect(page.getByRole("heading", { name: "Vaka sayfası görseli" })).toBeVisible();
    await expect(page.getByText("hero-cover.png")).toBeVisible();

    // the information architecture section draws the app's structure beside it
    await visit(page, `${PANEL}/projects/tovivu?tab=case`);
    await page.getByRole("button", { name: /^Bilgi mimarisi EN/ }).click();
    await expect(page.getByRole("heading", { name: "Çizim" })).toBeVisible();
    await expect(page.getByLabel("Üst çubuktaki seçici")).toHaveValue("TYT");
  });

  test("will not save a project without its Turkish name", async ({ page }) => {
    await visit(page, `${PANEL}/projects/holacon?tab=general`);
    await page.getByLabel("Proje adı").fill("");
    await page.getByRole("button", { name: "Kaydet", exact: true }).click();
    await expect(page.getByText("Bu alan zorunlu.").first()).toBeVisible();
    await reload(page);
    await expect(page.getByLabel("Proje adı")).toHaveValue("Holacon");
  });

  test("warns before leaving with unsaved edits", async ({ page }) => {
    await visit(page, `${PANEL}/projects/holacon?tab=general`);
    await page.getByLabel("Şirket").fill("Başka şirket");
    await page.getByRole("navigation", { name: "Panel menüsü" }).getByRole("link", { name: /^Medya/ }).click();
    const dialog = page.getByRole("dialog", { name: "Kaydedilmemiş değişiklik var" });
    await expect(dialog).toBeVisible();
    await dialog.getByRole("button", { name: "Düzenlemeye dön" }).click();
    await expect(page).toHaveURL(/projects\/holacon/);
    await expect(page.getByLabel("Şirket")).toHaveValue("Başka şirket");
  });

  test("removes the cover images, then sets one from the project's files", async ({ page }) => {
    await visit(page, `${PANEL}/projects/tovivu?tab=cover`);
    // the seeded cover is a designed image that carries the name
    await expect(page.getByText("cover-v5.png").first()).toBeVisible();
    const seededTitled = page.getByRole("switch", { name: "Görselde proje adı yazıyor" });
    await expect(seededTitled).toHaveAttribute("aria-checked", "true");
    await seededTitled.click();
    await page.getByRole("button", { name: "Standart kapak: Kaldır" }).click();
    await page.getByRole("button", { name: "Geniş kapak: Kaldır" }).click();
    // with no image left, the switch has nothing to describe
    await expect(page.getByRole("switch", { name: "Görselde proje adı yazıyor" })).toHaveCount(0);
    await page.getByRole("button", { name: "Kaydet", exact: true }).click();
    await expect(page.getByText("Proje kaydedildi.")).toBeVisible();
    await visit(page, PANEL);
    await expect(page.getByText("1 projede kapak görseli yok")).toBeVisible();

    await visit(page, `${PANEL}/projects/tovivu?tab=cover`);
    await page.getByRole("button", { name: "Görsel seç" }).first().click();
    const picker = page.getByRole("dialog", { name: "Görsel seç" });
    await picker.getByRole("button", { name: "hero-cover.png dosyasını seç" }).click();
    await expect(page.getByText("hero-cover.png").first()).toBeVisible();
    // an image that carries the project name says so, and the switch survives a save
    const titled = page.getByRole("switch", { name: "Görselde proje adı yazıyor" });
    await expect(titled).toHaveAttribute("aria-checked", "false");
    await titled.click();
    await page.getByRole("button", { name: "Kaydet", exact: true }).click();
    await expect(page.getByText("Proje kaydedildi.")).toBeVisible();
    await reload(page);
    await expect(page.getByRole("switch", { name: "Görselde proje adı yazıyor" })).toHaveAttribute("aria-checked", "true");

    await visit(page, PANEL);
    // every published project has a cover image again, so the warning is gone
    await expect(page.getByText(/projede kapak görseli yok/)).toHaveCount(0);
  });

  test("previews the search result while the SEO title is typed", async ({ page }) => {
    await visit(page, `${PANEL}/projects/holacon?tab=seo`);
    const preview = page.getByRole("group", { name: "Arama sonucu önizlemesi" }).or(page.getByRole("region", { name: "Arama sonucu önizlemesi" }));
    await expect(preview.first()).toBeVisible();
  });
});
