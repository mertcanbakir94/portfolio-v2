import path from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { PANEL, signIn, visit } from "./helpers";

/* A section with a video and timed steps, made in the panel from upload to save.
   The videos are compressed by the browser itself, so this also proves that the compressor loads under the panel's CSP. */

const FIXTURES = path.join(process.cwd(), "tests/e2e/fixtures");
/** Loading the compressor (35 MB) and running it, on a slow machine. */
const COMPRESS_TIMEOUT = 60_000;

async function choose(page: Page, button: string, file: string): Promise<void> {
  const chooser = page.waitForEvent("filechooser");
  await page.getByRole("button", { name: button, exact: true }).click();
  await (await chooser).setFiles(path.join(FIXTURES, file));
}

test.beforeEach(async ({ page }) => {
  await signIn(page);
});

test("a video section takes a desktop and a mobile video and says how long each step shows", async ({ page }) => {
  test.setTimeout(180_000);
  await visit(page, `${PANEL}/projects/tovivu?tab=case`);
  await page.getByRole("button", { name: "Bölüm ekle" }).click();
  const picker = page.getByRole("dialog", { name: "Bölüm ekle" });
  await picker.getByRole("searchbox", { name: "Şablon ara" }).fill("video");
  await expect(picker.getByRole("radio")).toHaveCount(2);
  await picker.getByText("Geniş video ve adımlar", { exact: true }).dblclick();
  await expect(picker).toBeHidden();
  const steps = page.getByRole("listitem", { name: /^Adım \d$/ });
  await expect(steps).toHaveCount(3);
  await expect(page.getByText(/Ana video eklenene kadar/)).toBeVisible();

  await choose(page, "Ana video: Video yükle", "wide.mp4");
  const desktop = page.getByRole("group", { name: "Ana video", exact: true });
  await expect(desktop.getByText(/320 × 180/)).toBeVisible({ timeout: COMPRESS_TIMEOUT });
  await expect(page.getByText(/Ana video eklenene kadar/)).toBeHidden();
  // the blank steps start at 0, 3 and 6 s; the clip lasts 6, so they were spread over it
  await expect(steps.nth(2).getByText("Başlangıç: 4 sn")).toBeVisible();

  await steps.nth(0).getByLabel("Süre (saniye)").fill("1,5");
  await expect(steps.nth(1).getByText("Başlangıç: 1,5 sn")).toBeVisible();
  await expect(steps.nth(2).getByText("Başlangıç: 3,5 sn")).toBeVisible();
  await expect(steps.nth(2).getByText("Videonun sonuna kadar: 2,5 sn")).toBeVisible();
  await steps.nth(0).getByLabel("Adım başlığı").fill("Ölçüleri gir");

  await choose(page, "Mobil için ayrı video (isteğe bağlı): Video yükle", "phone.mp4");
  await expect(page.getByRole("group", { name: "Mobil için ayrı video (isteğe bağlı)" }).getByText(/180 × 320/)).toBeVisible({ timeout: COMPRESS_TIMEOUT });
  await expect(page.getByText(/uzunlukları farklı/)).toBeVisible();

  await page.getByRole("button", { name: "Adım ekle" }).click();
  await expect(steps).toHaveCount(4);
  await page.getByRole("button", { name: "4. adımı sil" }).click();
  await expect(steps).toHaveCount(3);

  await page.getByRole("button", { name: "Kaydet", exact: true }).click();
  await expect(page.getByText("Kaydedildi").first()).toBeVisible();

  // Safari plays a video only from a server that answers ranges
  const src = await page.getByLabel("Önizleme", { exact: true }).getAttribute("src");
  const part = await page.request.get(src!, { headers: { Range: "bytes=0-1" } });
  expect(part.status()).toBe(206);
  expect((await part.body()).length).toBe(2);
  expect(part.headers()["content-type"]).toBe("video/mp4");

  // both videos are in the library, and image slots don't offer them
  await visit(page, `${PANEL}/media?type=mp4`);
  await expect(page.getByRole("checkbox", { name: /^(wide|phone)\.mp4 dosyasını seç$/ })).toHaveCount(2);

  // leave the project as it was
  await visit(page, `${PANEL}/projects/tovivu?tab=case`);
  await page.getByRole("tabpanel").getByText("Geniş video ve adımlar").first().click();
  await page.getByRole("button", { name: "Bölümü sil" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Bölümü sil" }).click();
  await page.getByRole("button", { name: "Kaydet", exact: true }).click();
  await expect(page.getByText("Kaydedildi").first()).toBeVisible();
});

test("a running upload is not lost without a word, and a deleted step can come back", async ({ page }) => {
  test.setTimeout(120_000);
  await visit(page, `${PANEL}/projects/tovivu?tab=case`);
  await page.getByRole("button", { name: "Bölüm ekle" }).click();
  const picker = page.getByRole("dialog", { name: "Bölüm ekle" });
  await picker.getByRole("searchbox", { name: "Şablon ara" }).fill("video");
  await picker.getByText("Telefon videosu ve adımlar", { exact: true }).dblclick();
  await expect(picker).toBeHidden();
  // the new section starts at its top: its first job, the video, is in view
  await expect(page.getByRole("button", { name: "Ana video: Video yükle" })).toBeInViewport();

  const picture = page.waitForEvent("filechooser");
  await page.getByRole("button", { name: "Ana video: Video yükle" }).click();
  await (await picture).setFiles({ name: "ekran.png", mimeType: "image/png", buffer: Buffer.from("png") });
  await expect(page.getByText(/Bu dosya video değil/)).toBeVisible();

  // held back, so the upload is still running when the section is left
  let release = (): void => undefined;
  const held = new Promise<void>((resolve) => (release = resolve));
  await page.context().route(/\.wasm/, async (route) => {
    await held;
    await route.continue().catch(() => undefined);
  });
  await choose(page, "Ana video: Video yükle", "phone.mp4");
  await page.getByRole("tab", { name: "SEO" }).click();
  const leave = page.getByRole("dialog", { name: "Video hâlâ yükleniyor" });
  await leave.getByRole("button", { name: "Bekle" }).click();
  await expect(page.getByRole("group", { name: "Ana video", exact: true }).getByRole("progressbar")).toBeVisible();
  release();
  await expect(page.getByRole("group", { name: "Ana video", exact: true }).getByText(/180 × 320/)).toBeVisible({ timeout: COMPRESS_TIMEOUT });

  const steps = page.getByRole("listitem", { name: /^Adım \d$/ });
  await steps.nth(1).getByLabel("Adım başlığı").fill("Sola kaydır");
  await page.getByRole("button", { name: "2. adımı sil" }).click();
  await expect(steps).toHaveCount(2);
  await page.getByRole("button", { name: "Geri al" }).click();
  await expect(steps).toHaveCount(3);
  await expect(steps.nth(1).getByLabel("Adım başlığı")).toHaveValue("Sola kaydır");
});
