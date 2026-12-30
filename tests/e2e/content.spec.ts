import { expect, test, type Page } from "@playwright/test";
import { PANEL, reload, signIn, visit } from "./helpers";

/* Home page copy and Experience. */

test.beforeEach(async ({ page }) => {
  await signIn(page);
});

test.describe("home page copy", () => {
  test("saves the hero sentence and takes the save back with undo", async ({ page }) => {
    await visit(page, `${PANEL}/home`);
    const save = page.getByRole("button", { name: "Kaydet", exact: true });
    await expect(save).toBeDisabled();

    const lead = page.getByLabel("Ana cümle", { exact: true });
    const original = await lead.inputValue();
    await lead.fill("Test için değiştirilen ana cümle.");
    await save.click();
    await expect(page.getByText("Değişiklikler kaydedildi.")).toBeVisible();

    await page.getByRole("button", { name: "Geri al" }).click();
    await expect(page.getByText("Önceki sürüm geri yüklendi.")).toBeVisible();
    await reload(page);
    await expect(page.getByLabel("Ana cümle", { exact: true })).toHaveValue(original);
  });

  test("edits the lists of the roots and capabilities sections", async ({ page }) => {
    await visit(page, `${PANEL}/home?section=roots`);
    const figure = page.getByLabel("Büyük rakam", { exact: true });
    await expect(figure).toHaveValue("7+");
    await expect(page.getByRole("button", { name: /^Ödül 3: DesignNow/ })).toContainText("DesignNow");
    await figure.fill("8+");
    await page.getByRole("button", { name: "Kaydet", exact: true }).click();
    await expect(page.getByText("Değişiklikler kaydedildi.")).toBeVisible();
    await reload(page);
    await expect(page.getByLabel("Büyük rakam", { exact: true })).toHaveValue("8+");
    await page.getByLabel("Büyük rakam", { exact: true }).fill("7+");
    await page.getByRole("button", { name: "Kaydet", exact: true }).click();
    await expect(page.getByText("Değişiklikler kaydedildi.")).toBeVisible();

    // the first place is highlighted; ticking another award highlights it too
    const designNow = page.getByRole("checkbox", { name: /DesignNow/ });
    await expect(designNow).toBeChecked();
    await expect(page.getByRole("checkbox", { name: /Unilever/ })).not.toBeChecked();

    await page.getByRole("navigation", { name: "Bölümler" }).getByRole("link", { name: "Yetenekler" }).click();
    await expect(page.getByRole("button", { name: /^Yetkinlik grubu 1: UX/ })).toContainText("UX/UI tasarım");
    await expect(page.getByRole("button", { name: /^Dil 1: Türkçe/ })).toContainText("Türkçe");
  });

  test("keeps unsaved edits while moving between sections", async ({ page }) => {
    await visit(page, `${PANEL}/home`);
    await page.getByLabel("Birincil buton").fill("İşlere bak");
    await page.getByRole("navigation", { name: "Bölümler" }).getByRole("link", { name: "Yaklaşım" }).click();
    await expect(page).toHaveURL(/section=approach/);
    await expect(page.getByRole("heading", { name: "Adımlar" })).toBeVisible();
    // the numbers sit with the steps, as on the site
    await expect(page.getByRole("heading", { name: "Sayılar" })).toBeVisible();

    await page.getByRole("navigation", { name: "Bölümler" }).getByRole("link", { name: "Hero" }).click();
    await expect(page.getByLabel("Birincil buton")).toHaveValue("İşlere bak");
  });

  test("opens the section named in the URL", async ({ page }) => {
    await visit(page, `${PANEL}/home?section=contact`);
    await expect(page.getByRole("navigation", { name: "Bölümler" }).getByRole("link", { name: "İletişim" })).toHaveAttribute("aria-current", /page|true/);
    await expect(page.getByLabel("Form başlığı", { exact: true })).toBeVisible();
  });

  test("rejects a counter value that is not a number", async ({ page }) => {
    await visit(page, `${PANEL}/home?section=approach`);
    const value = page.getByRole("textbox", { name: "Değer, Sayı 1" });
    await value.fill("çok");
    await page.getByRole("button", { name: "Kaydet", exact: true }).click();
    await expect(page.getByText("Sayı gir;", { exact: false })).toBeVisible();
    await reload(page);
    await expect(page.getByRole("textbox", { name: "Değer, Sayı 1" })).toHaveValue("7+");
  });

  test("offers a new counter only while there are fewer than four", async ({ page }) => {
    await visit(page, `${PANEL}/home?section=approach`);
    await expect(page.getByRole("button", { name: "Sayı ekle" })).toHaveCount(0);
    await page.getByRole("button", { name: "4. sayıyı sil" }).click();
    await expect(page.getByRole("button", { name: "Sayı ekle" })).toBeVisible();
    await page.getByRole("button", { name: "Sayı ekle" }).click();
    await expect(page.getByRole("button", { name: "Sayı ekle" })).toHaveCount(0);
  });
});

test.describe("experience", () => {
  const roles = (page: Page) => page.getByRole("list", { name: "Roller" }).locator("> li");

  test("lists the four roles, newest first, with the first one open", async ({ page }) => {
    await visit(page, `${PANEL}/experience`);
    await expect(roles(page)).toHaveCount(4);
    await expect(roles(page).first()).toContainText("Elratech Software · Eyl 2025 – Kas 2026");
    await expect(roles(page).first().getByRole("button", { expanded: true })).toBeVisible();
    await expect(roles(page).last()).toContainText("KAR Design · Oca 2019 – Haz 2021");
  });

  test("opens the role named in the URL", async ({ page }) => {
    await visit(page, `${PANEL}/experience?role=kar-design`);
    await expect(roles(page).last().getByRole("button", { name: "Endüstriyel Tasarımcı", exact: true })).toHaveAttribute("aria-expanded", "true");
    await expect(roles(page).last().getByLabel("Şirket")).toHaveValue("KAR Design");
  });

  test("saves an edited summary and keeps it after a reload", async ({ page }) => {
    await visit(page, `${PANEL}/experience?role=kar-design`);
    const card = roles(page).last();
    const summary = card.getByLabel("Özet");
    const original = await summary.inputValue();
    await summary.fill(`${original} (test)`);
    await card.getByRole("button", { name: "Rolü kaydet" }).click();
    await expect(page.getByText("Rol kaydedildi.")).toBeVisible();

    await reload(page);
    await expect(roles(page).last().getByLabel("Özet")).toHaveValue(`${original} (test)`);
    await roles(page).last().getByLabel("Özet").fill(original);
    await roles(page).last().getByRole("button", { name: "Rolü kaydet" }).click();
    await expect(page.getByText("Rol kaydedildi.")).toBeVisible();
  });

  test("puts the stored values back with Vazgeç", async ({ page }) => {
    await visit(page, `${PANEL}/experience?role=kar-design`);
    const card = roles(page).last();
    await card.getByLabel("Şirket").fill("Başka şirket");
    await card.getByRole("button", { name: "Vazgeç" }).click();
    await expect(card.getByLabel("Şirket")).toHaveValue("KAR Design");
  });

  test("will not save a role without a title or with the end before the start", async ({ page }) => {
    await visit(page, `${PANEL}/experience?role=kar-design`);
    const card = roles(page).last();
    await card.getByLabel("Unvan").fill("");
    await card.getByRole("button", { name: "Rolü kaydet" }).click();
    await expect(card.getByText("Bu alan zorunlu.")).toBeVisible();

    await card.getByLabel("Unvan").fill("Endüstriyel Tasarımcı");
    await card.getByLabel("Bitiş").fill("2018-01");
    await card.getByRole("button", { name: "Rolü kaydet" }).click();
    await expect(card.getByText("Bitiş, başlangıçtan önce olamaz.")).toBeVisible();
  });

  test("adds a current role at the top and deletes it again", async ({ page }) => {
    await visit(page, `${PANEL}/experience`);
    await page.getByRole("button", { name: "Rol ekle" }).click();
    // The unsaved role opens above the list and is the only open card, so its fields are unique on the page.
    await expect(page.getByRole("heading", { name: "Yeni rol" })).toBeVisible();
    await page.getByRole("textbox", { name: "Unvan", exact: true }).fill("Test Rolü");
    await page.getByRole("textbox", { name: "Title", exact: true }).fill("Test Role");
    await page.getByLabel("Şirket").fill("E2E Şirketi");
    await page.getByLabel("Başlangıç").fill("2026-01");
    await expect(page.getByRole("checkbox", { name: "Hâlâ burada çalışıyorum" })).toBeChecked();
    await page.getByRole("button", { name: "Rolü kaydet" }).click();
    await expect(page.getByText("Rol eklendi.")).toBeVisible();
    await expect(roles(page)).toHaveCount(5);
    await expect(roles(page).first()).toContainText("E2E Şirketi · Oca 2026 – Günümüz");

    await reload(page);
    await expect(roles(page)).toHaveCount(5);
    const created = roles(page).first();
    const toggle = created.getByRole("button", { name: "Test Rolü", exact: true });
    if ((await toggle.getAttribute("aria-expanded")) !== "true") await toggle.click();
    await created.getByRole("button", { name: "Rolü sil" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Sil" }).click();
    await expect(page.getByText("Rol silindi.")).toBeVisible();
    await expect(roles(page)).toHaveCount(4);
  });

  test("shows a project's name, not its address, on a selected-project chip", async ({ page }) => {
    await visit(page, `${PANEL}/experience`);
    const chips = roles(page).first().getByRole("list", { name: "Seçili projeler" });
    await expect(chips).toContainText("Online Sağlık Platformu");
    await expect(chips).not.toContainText("online-healthcare-platform");
  });

  test("picks a published project from the list, saves it and keeps it after a reload", async ({ page }) => {
    await visit(page, `${PANEL}/experience?role=kar-design`);
    const card = roles(page).last();
    await card.getByRole("button", { name: "Projelerinden seç" }).click();
    await expect(page.getByRole("menuitem", { name: "Online Sağlık Platformu" })).toHaveCount(0);
    await page.getByRole("menuitem", { name: "Uyar Global" }).click();
    await expect(card.getByRole("list", { name: "Seçili projeler" }).getByText("Uyar Global", { exact: true })).toBeVisible();
    await card.getByRole("button", { name: "Rolü kaydet" }).click();
    await expect(page.getByText("Rol kaydedildi.")).toBeVisible();

    await reload(page);
    const saved = roles(page).last();
    await expect(saved.getByRole("list", { name: "Seçili projeler" }).getByText("Uyar Global", { exact: true })).toBeVisible();
    await saved.getByRole("button", { name: "Projelerinden seç" }).click();
    await expect(page.getByRole("menuitem", { name: "Uyar Global" })).toBeDisabled();
    await page.keyboard.press("Escape");
    await saved.getByRole("button", { name: "Uyar Global projesini kaldır" }).click();
    await saved.getByRole("button", { name: "Rolü kaydet" }).click();
    await expect(page.getByText("Rol kaydedildi.")).toBeVisible();
  });

  test("edits the public page of a project without a case study, and refuses an address that is not https", async ({ page }) => {
    await visit(page, `${PANEL}/experience?role=kar-design`);
    const card = roles(page).last();
    const robee = card.getByRole("textbox", { name: "Robee", exact: true });
    await expect(robee).toHaveValue("https://www.tekhnelogos.com/urunlerimiz/robee");

    await robee.fill("http://robee.example");
    await card.getByRole("button", { name: "Rolü kaydet" }).click();
    await expect(card.getByText("https:// ile başlayan geçerli bir adres gir.")).toBeVisible();

    await robee.fill("https://robee.example/");
    await card.getByRole("button", { name: "Rolü kaydet" }).click();
    await expect(page.getByText("Rol kaydedildi.")).toBeVisible();
    await reload(page);
    const saved = roles(page).last().getByRole("textbox", { name: "Robee", exact: true });
    await expect(saved).toHaveValue("https://robee.example/");

    await saved.fill("https://www.tekhnelogos.com/urunlerimiz/robee");
    await roles(page).last().getByRole("button", { name: "Rolü kaydet" }).click();
    await expect(page.getByText("Rol kaydedildi.")).toBeVisible();
  });

  test("moves a role down and up from its menu", async ({ page }) => {
    await visit(page, `${PANEL}/experience`);
    await page.getByRole("button", { name: /Ürün UI\/UX Tasarımcısı.*diğer işlemler/ }).click();
    await page.getByRole("menuitem", { name: "Aşağı taşı" }).click();
    await expect(page.getByText("Sıra güncellendi.")).toBeVisible();
    await expect(roles(page).nth(1)).toContainText("Elratech Software");

    await page.getByRole("button", { name: /Ürün UI\/UX Tasarımcısı.*diğer işlemler/ }).click();
    await page.getByRole("menuitem", { name: "Yukarı taşı" }).click();
    await expect(roles(page).first()).toContainText("Elratech Software");
  });
});
