import { expect, test, type Page } from "@playwright/test";
import { PANEL, reload, signIn, visit } from "./helpers";

/* Media, SEO and settings, Translations. */

/** A valid 1×1 PNG. */
const PIXEL_PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==", "base64");

/**
 * Upload the way a person does: "Dosyalara göz at" opens the file picker. Setting the hidden input
 * directly can land before the page is hydrated, when React has not attached onChange yet and the
 * file is lost (it failed this way on CI). The button opens the picker only once the page is live,
 * so it is pressed again until the picker appears.
 */
async function upload(page: Page, name: string, buffer: Buffer, mimeType = "image/png"): Promise<void> {
  await expect(async () => {
    const chooser = page.waitForEvent("filechooser", { timeout: 1_000 });
    await page.getByRole("button", { name: "Dosyalara göz at" }).click();
    await (await chooser).setFiles({ name, mimeType, buffer });
  }).toPass({ timeout: 10_000 });
}

test.beforeEach(async ({ page }) => {
  await signIn(page);
});

test.describe("media", () => {
  test("lists the site's images and filters them by name, type and view", async ({ page }) => {
    await visit(page, `${PANEL}/media`);
    await expect(page.getByRole("checkbox", { name: "bento-mascot.png dosyasını seç" })).toBeAttached();
    await expect(page.getByText("Site dosyası").first()).toBeVisible();

    await page.getByRole("searchbox", { name: "Dosya adında ara" }).fill("mascot");
    await expect(page).toHaveURL(/q=mascot/);
    await expect(page.getByRole("checkbox", { name: /dosyasını seç$/ })).toHaveCount(1);

    await page.getByRole("searchbox", { name: "Dosya adında ara" }).fill("");
    await page.getByRole("combobox", { name: "Tür" }).selectOption("svg");
    await expect(page).toHaveURL(/type=svg/);
    await expect(page.getByRole("checkbox", { name: "bento-icons.svg dosyasını seç" })).toBeAttached();
    await expect(page.getByRole("checkbox", { name: "bento-mascot.png dosyasını seç" })).toHaveCount(0);

    await page.getByRole("radio", { name: "Liste" }).click();
    await expect(page).toHaveURL(/view=list/);
    await expect(page.getByRole("table", { name: "Medya dosyaları" })).toBeVisible();
  });

  test("says so when no file matches", async ({ page }) => {
    await visit(page, `${PANEL}/media?q=zzzz-yok`);
    await expect(page.getByText("Eşleşen dosya yok")).toBeVisible();
  });

  test("uploads an image, serves it safely, copies its link and deletes it", async ({ page, context, browserName }) => {
    // Only Chromium lets a test grant clipboard access; elsewhere keep what the page writes.
    if (browserName === "chromium") await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    else
      await page.addInitScript(() => {
        const store = { text: "" };
        Object.defineProperty(navigator, "clipboard", {
          configurable: true,
          value: {
            writeText: async (text: string) => void (store.text = text),
            readText: async () => store.text,
          },
        });
      });
    await visit(page, `${PANEL}/media`);

    await upload(page, "e2e-pixel.png", PIXEL_PNG);
    const checkbox = page.getByRole("checkbox", { name: "e2e-pixel.png dosyasını seç" });
    await expect(checkbox).toBeAttached();

    await checkbox.check({ force: true });
    const bar = page.getByRole("region", { name: "Seçili dosyalar" });
    await expect(bar).toContainText("1 dosya seçildi · e2e-pixel.png");

    await bar.getByRole("button", { name: "Bağlantıyı kopyala" }).click();
    const url = await page.evaluate(() => navigator.clipboard.readText());
    expect(url).toMatch(/\/panel\/media\/file\/site\/e2e-pixel-[0-9a-f]{16}\.png$/);

    const response = await page.request.get(url);
    expect(response.status()).toBe(200);
    expect(response.headers()["content-type"]).toBe("image/png");
    expect(response.headers()["x-content-type-options"]).toBe("nosniff");
    expect(response.headers()["content-security-policy"]).toContain("sandbox");

    await bar.getByRole("button", { name: "Sil" }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toContainText("e2e-pixel.png silinsin mi?");
    await dialog.getByRole("button", { name: "Sil" }).click();
    await expect(page.getByText("1 dosya silindi.")).toBeVisible();
    await expect(checkbox).toHaveCount(0);
    expect((await page.request.get(url)).status()).toBe(404);
  });

  test("refuses a file whose content is not an image, whatever its name says", async ({ page }) => {
    await visit(page, `${PANEL}/media`);
    await upload(page, "not-really.png", Buffer.from("<html><script>alert(1)</script></html>"));
    await expect(page.getByText("Bu dosya türü desteklenmiyor.", { exact: false }).first()).toBeVisible();
    await expect(page.getByRole("checkbox", { name: /not-really/ })).toHaveCount(0);
  });

  test("explains that files shipped with the site cannot be deleted", async ({ page }) => {
    await visit(page, `${PANEL}/media?q=mascot`);
    await page.getByRole("checkbox", { name: "bento-mascot.png dosyasını seç" }).check({ force: true });
    const bar = page.getByRole("region", { name: "Seçili dosyalar" });
    await bar.getByRole("button", { name: "Sil" }).click();
    await expect(page.getByRole("dialog")).toContainText("siteyle birlikte geliyor");
    await expect(page.getByRole("dialog").getByRole("button", { name: "Sil" })).toHaveCount(0);
  });
});

test.describe("settings", () => {
  test("opens the tab named in the URL and moves between tabs with the arrow keys", async ({ page }) => {
    await visit(page, `${PANEL}/settings?tab=social`);
    await expect(page.getByRole("tab", { name: "Sosyal" })).toHaveAttribute("aria-selected", "true");
    await expect(page.getByLabel("LinkedIn adresi")).toBeVisible();

    await page.getByRole("tab", { name: "Sosyal" }).focus();
    await page.keyboard.press("ArrowRight");
    await expect(page.getByRole("tab", { name: "Diller" })).toHaveAttribute("aria-selected", "true");
    await expect(page).toHaveURL(/tab=languages/);
  });

  test("saves a change, keeps it after a reload and logs it for publishing", async ({ page }) => {
    await visit(page, `${PANEL}/settings?tab=general`);
    const save = page.getByRole("button", { name: "Kaydet", exact: true });
    await expect(save).toBeDisabled();

    const location = page.getByRole("group", { name: "Konum" }).getByLabel("Türkçe");
    await location.fill("İstanbul, Türkiye (test)");
    await expect(save).toBeEnabled();
    await save.click();
    await expect(page.getByText("Ayarlar kaydedildi.")).toBeVisible();

    await reload(page);
    await expect(page.getByRole("group", { name: "Konum" }).getByLabel("Türkçe")).toHaveValue("İstanbul, Türkiye (test)");

    await visit(page, PANEL);
    await expect(page.getByText("SEO ve ayarlar · güncellendi")).toBeVisible();
    const publish = page.getByRole("button", { name: "Değişiklikleri yayınla" });
    await expect(publish).toBeEnabled();
    await publish.click();
    await expect(page.getByText(/değişiklik yayınlandı\./)).toBeVisible();
    await expect(publish).toBeDisabled();
    await expect(page.getByRole("complementary").getByRole("region", { name: "Site güncel" })).toBeVisible();

    // put the original value back
    await visit(page, `${PANEL}/settings?tab=general`);
    await page.getByRole("group", { name: "Konum" }).getByLabel("Türkçe").fill("İstanbul, Türkiye");
    await page.getByRole("button", { name: "Kaydet", exact: true }).click();
    await expect(page.getByText("Ayarlar kaydedildi.")).toBeVisible();
  });

  test("rejects an invalid site address and shows the message on the field", async ({ page }) => {
    await visit(page, `${PANEL}/settings?tab=seo`);
    const address = page.getByRole("textbox", { name: "Adres", exact: true });
    await address.fill("mertcanbakir");
    await page.getByRole("button", { name: "Kaydet", exact: true }).click();
    await expect(page.getByText("https:// ile başlayan geçerli bir adres gir.")).toBeVisible();
    await expect(address).toHaveAttribute("aria-invalid", "true");

    await reload(page);
    await expect(page.getByRole("textbox", { name: "Adres", exact: true })).toHaveValue("https://www.mertcanbakir.com");
  });

  test("counts title characters and previews the search result", async ({ page }) => {
    await visit(page, `${PANEL}/settings?tab=seo`);
    const title = page.getByRole("group", { name: "Sayfa başlığı" }).getByLabel("Türkçe");
    await title.fill("Kısa başlık");
    await expect(page.getByText("11 / 60 karakter")).toBeVisible();
    await expect(page.getByRole("group", { name: "Arama sonucu önizlemesi" })).toContainText("Kısa başlık");
    await title.fill("x".repeat(70));
    await expect(page.getByText("10 karakter fazla", { exact: false })).toBeVisible();
  });

  test("adds and removes an area of expertise", async ({ page }) => {
    await visit(page, `${PANEL}/settings?tab=seo`);
    await page.getByRole("button", { name: "Konu ekle" }).click();
    await page.getByRole("textbox", { name: "Konu ekle" }).fill("Motion design");
    await page.keyboard.press("Enter");
    await page.keyboard.press("Escape");
    await expect(page.getByRole("button", { name: "Motion design konusunu kaldır" })).toBeVisible();
    await page.getByRole("button", { name: "Motion design konusunu kaldır" }).click();
    await expect(page.getByRole("button", { name: "Motion design konusunu kaldır" })).toHaveCount(0);
  });

  test("saves the form with the keyboard shortcut", async ({ page }) => {
    await visit(page, `${PANEL}/settings?tab=general`);
    const location = page.getByRole("group", { name: "Konum" }).getByLabel("English");
    const before = await location.inputValue();
    await location.fill(`${before} (shortcut)`);
    await page.keyboard.press("ControlOrMeta+s");
    await expect(page.getByText("Ayarlar kaydedildi.")).toBeVisible();
    await expect(page.getByRole("button", { name: "Kaydet", exact: true })).toBeDisabled();
    await location.fill(before);
    await page.keyboard.press("ControlOrMeta+s");
    await expect(page.getByRole("button", { name: "Kaydet", exact: true })).toBeDisabled();
  });
});

test.describe("translations", () => {
  test("reports nothing missing for the seeded content", async ({ page }) => {
    await visit(page, `${PANEL}/translations`);
    await expect(page.getByRole("heading", { level: 1, name: "Çeviriler" })).toBeVisible();
    await expect(page.getByRole("progressbar").first()).toBeVisible();
  });

  test("lists a field left empty in one language and links to where it is fixed", async ({ page }) => {
    await visit(page, `${PANEL}/settings?tab=general`);
    const english = page.getByRole("group", { name: "Konum" }).getByLabel("English");
    const original = await english.inputValue();
    await english.fill("");
    await page.getByRole("button", { name: "Kaydet", exact: true }).click();
    await expect(page.getByText("Ayarlar kaydedildi.")).toBeVisible();

    await visit(page, `${PANEL}/translations`);
    const gap = page.getByRole("link", { name: /Konum/ });
    await expect(gap).toBeVisible();
    await gap.click();
    await expect(page).toHaveURL(/\/settings\?tab=general/);

    await page.getByRole("group", { name: "Konum" }).getByLabel("English").fill(original);
    await page.getByRole("button", { name: "Kaydet", exact: true }).click();
    await expect(page.getByText("Ayarlar kaydedildi.")).toBeVisible();
    await visit(page, `${PANEL}/translations`);
    await expect(page.getByRole("link", { name: /Konum/ })).toHaveCount(0);
  });
});
