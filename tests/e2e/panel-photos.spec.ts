import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import sharp from "sharp";
import { PANEL, overflowsSideways, publishAll, refill, reload, signIn, visit, VIEWPORTS, ZOOM_RULES } from "./helpers";

/* "Fotoğraflar" in the panel, and what it puts on the home page. The specs share one store: the last test
   leaves it without photos, so the section shows its placeholders again (photos.spec.ts counts on them). */

test.describe.configure({ mode: "serial" });

interface TestFile {
  name: string;
  mimeType: string;
  buffer: Buffer;
}

/** As a camera writes it: large, lying on its side, with its camera and a position inside. */
async function cameraFile(): Promise<TestFile> {
  const buffer = await sharp({ create: { width: 4200, height: 2800, channels: 3, background: "#2f6f8f" } })
    .jpeg()
    .withExif({
      IFD0: { Make: "SONY", Model: "ILCE-7M4" },
      IFD2: { DateTimeOriginal: "2024:06:01 14:03:22", LensModel: "FE 35mm F1.8", FNumber: "18/10", ExposureTime: "1/250", FocalLength: "35/1", ISOSpeedRatings: "100" },
      IFD3: { GPSLatitudeRef: "N", GPSLatitude: "38/1 25/1 0/1" },
    })
    .withMetadata({ orientation: 6 })
    .toBuffer();
  return { name: "DSC_0042.JPG", mimeType: "image/jpeg", buffer };
}

async function png(name: string, background: string): Promise<TestFile> {
  return { name, mimeType: "image/png", buffer: await sharp({ create: { width: 900, height: 600, channels: 3, background } }).png().toBuffer() };
}

/** Pressed again until the picker appears: before the page is live the button does nothing. */
async function upload(page: Page, files: TestFile[]): Promise<void> {
  await expect(async () => {
    const chooser = page.waitForEvent("filechooser", { timeout: 1_000 });
    await page.getByRole("button", { name: "Dosyalara göz at" }).click();
    await (await chooser).setFiles(files);
  }).toPass({ timeout: 10_000 });
}

const cards = (page: Page) => page.getByRole("region", { name: "Fotoğraflar", exact: true }).getByRole("listitem");
const editor = (page: Page) => page.getByRole("dialog", { name: "Fotoğraf bilgileri" });

test.beforeEach(async ({ page }) => {
  await signIn(page);
});

test("uploads photos from the camera, scaled down, upright and without the position", async ({ page }) => {
  await visit(page, `${PANEL}/photos`);
  await expect(page.getByText("Henüz fotoğraf yok")).toBeVisible();

  const notAPhoto = { name: "notes.jpg", mimeType: "image/jpeg", buffer: Buffer.from("not a photo") };
  await upload(page, [await cameraFile(), await png("second.png", "#8f5f2f"), notAPhoto]);
  await expect(cards(page)).toHaveCount(2);
  await expect(page.getByRole("region", { name: "Yüklemeler" })).toContainText("Bu dosya açılamadı");
  await expect(cards(page).nth(1)).toContainText("Dikey · yayın bekliyor");
  await expect(cards(page).nth(0)).toContainText("Yatay · yayın bekliyor");

  const src = (await cards(page).nth(1).locator("img").getAttribute("src"))!.split("?")[0];
  // the address without a size gives a copy too, not the stored file
  for (const size of ["", "?w=3840&q=75"]) {
    const sent = await sharp(await (await page.request.get(src + size)).body()).metadata();
    expect([sent.width, sent.height, sent.format]).toEqual([1707, 2560, "webp"]);
    expect(sent.exif).toBeUndefined();
  }
  // a small size, stored ready when the photo was added
  const small = await sharp(await (await page.request.get(`${src}?w=384&q=75`)).body()).metadata();
  expect([small.width, small.height, small.format]).toEqual([384, 576, "webp"]);

  await cards(page).nth(1).getByRole("button").click();
  const read = { Yıl: "2024", Kamera: "Sony ILCE-7M4", Lens: "FE 35mm F1.8", "Odak uzaklığı (mm)": "35" };
  for (const [label, value] of Object.entries(read)) await expect(editor(page).getByLabel(label, { exact: true })).toHaveValue(value);
});

test("describes one photo after the other, keeps what was typed, and hides one", async ({ page }) => {
  await visit(page, `${PANEL}/photos`);
  await cards(page).nth(0).getByRole("button").click();
  await expect(editor(page)).toContainText("1 / 2");

  await editor(page).getByLabel("Yer", { exact: true }).fill("İzmir");
  await editor(page).getByLabel("Yıl").fill("25");
  await editor(page).getByRole("button", { name: "Kaydet", exact: true }).click();
  await expect(editor(page).getByText("Yılı dört haneyle yaz")).toBeVisible();

  // closed with Escape: the edit waits on the card
  await page.keyboard.press("Escape");
  await expect(editor(page)).toBeHidden();
  await expect(cards(page).nth(0)).toContainText("Kaydedilmedi");
  await cards(page).nth(0).getByRole("button").click();
  await expect(editor(page).getByLabel("Yer", { exact: true })).toHaveValue("İzmir");

  await editor(page).getByLabel("Place").fill("Izmir");
  await editor(page).getByLabel("Yıl").fill("2025");
  await editor(page).getByLabel("Kamera").fill("Leica Q3");
  await editor(page).getByLabel("Lens").fill("Summilux 28mm F1.7 ASPH, a long name that wraps");
  await editor(page).getByLabel("Odak uzaklığı").fill("28");
  await editor(page).getByRole("button", { name: "Kaydet ve sonraki" }).click();

  await expect(editor(page)).toContainText("2 / 2");
  await expect(editor(page).getByLabel("Yer", { exact: true })).toBeFocused();
  await expect(editor(page).getByRole("button", { name: "Kaydet ve sonraki" })).toHaveCount(0);
  await editor(page).getByRole("switch", { name: "Sitede göster" }).click();
  await editor(page).getByRole("button", { name: "Kaydet", exact: true }).click();
  await expect(editor(page)).toBeHidden();
  await expect(cards(page).nth(1)).toContainText("Dikey · gizli"); // the refresh after the save is in: Firefox drops a reload made during it

  await reload(page);
  await expect(cards(page).nth(0)).toContainText("İzmir, 2025");
  await expect(cards(page).nth(0)).not.toContainText("Bilgi eksik");
  await expect(cards(page).nth(1)).toContainText("Dikey · gizli");
  await expect(cards(page).nth(1)).toContainText("Bilgi eksik");
});

test("is accessible, and its editor fits the screen from phone to wide", async ({ page }) => {
  await visit(page, `${PANEL}/photos`);
  expect((await new AxeBuilder({ page }).disableRules(ZOOM_RULES).analyze()).violations).toEqual([]);
  await cards(page).nth(0).getByRole("button").click();
  await expect(editor(page)).toBeVisible();
  await page.waitForTimeout(300); // the dialog fades in; contrast is measured on what is drawn
  expect((await new AxeBuilder({ page }).include("dialog[open]").analyze()).violations).toEqual([]);
  for (const size of [VIEWPORTS.phone, VIEWPORTS.tablet, VIEWPORTS.wide]) {
    await page.setViewportSize(size);
    expect(await overflowsSideways(page), `${size.width}px`).toBe(false);
    const box = (await editor(page).boundingBox())!;
    expect(box.x, `${size.width}px`).toBeGreaterThanOrEqual(0);
    expect(box.y + box.height, `${size.width}px`).toBeLessThanOrEqual(size.height);
  }
});

test("a publish puts the shown photo and the edited heading on the home page", async ({ page }) => {
  await visit(page, `${PANEL}/photos`);
  await page.getByRole("link", { name: "Başlığı düzenle" }).click();
  await expect(page).toHaveURL(/\/home\?section=photos/);
  const heading = page.getByLabel("Başlık · Türkçe").or(page.getByLabel("Başlık", { exact: true })).first();
  await expect(heading).toHaveValue("Ekranın dışında.");
  await heading.fill("Karelerim.");
  await page.getByRole("button", { name: "Kaydet", exact: true }).click();
  await expect(page.getByText("Değişiklikler kaydedildi.")).toBeVisible();

  await visit(page, "/tr");
  await expect(page.locator("#photos-title")).toHaveText("Ekranın dışında."); // still a draft
  await publishAll(page);

  await page.goto("/tr");
  const section = page.locator("#photos");
  await expect(page.locator("#photos-title")).toHaveText("Karelerim.");
  await section.scrollIntoViewIfNeeded();
  const photo = section.getByRole("button", { name: "Büyüt: İzmir, 2025" });
  await expect.poll(() => photo.locator("img").evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
  await expect(section.locator('img[src*="placeholder"]')).toHaveCount(0);
  await photo.dispatchEvent("click"); // the row drifts, so there is no still point to aim at
  await expect(page.locator(".photo-viewer-caption")).toContainText("İzmir, 2025");
  await expect(page.locator(".photo-viewer-gear")).toHaveText(["Leica Q3", /^Summilux/, "28 mm"]);

  // the address of the photo on screen leads home when it is opened by itself, also with the photo in the browser's cache
  const large = page.locator(".photo-viewer-frame img").last();
  await expect.poll(() => large.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
  const address = await large.evaluate((img: HTMLImageElement) => img.currentSrc);
  expect(address).toContain("/site/photos/");
  const tab = await page.context().newPage();
  await tab.goto(address);
  await expect(tab).toHaveURL(/\/(tr|en)$/);
  await tab.close();

  // the list keeps clear of the photo and of the edge of the screen, and takes no height from the photo but on a phone
  const sizes = [[2560, 1300], [1440, 800], [1440, 900], [1280, 711], [1024, 768], [768, 1024], [390, 844], [320, 568], [844, 390]];
  for (const [width, height] of sizes) {
    await page.setViewportSize({ width, height });
    await expect(async () => {
      const list = (await page.locator(".photo-viewer-tag").last().boundingBox())!;
      const frame = (await page.locator(".photo-viewer-frame").last().boundingBox())!;
      expect(list.y, `${width}x${height}`).toBeGreaterThanOrEqual(frame.y + frame.height);
      expect(list.y + list.height, `${width}x${height}`).toBeLessThanOrEqual(height - 8);
      // on a phone the list is in the middle; the arrows stay out: there is one photo
      if (width < 640) expect(Math.abs(list.x + list.width / 2 - width / 2), `${width}px`).toBeLessThanOrEqual(1);
      else expect(Math.abs(frame.y + frame.height / 2 - height / 2), `${width}x${height}`).toBeLessThanOrEqual(1);
    }).toPass({ timeout: 3_000 }); // the photo is still growing out of its row
  }

  await visit(page, `${PANEL}/photos`);
  await expect(cards(page).nth(0)).toContainText("Yatay · yayında");
});

test("deletes photos, and the site follows with the next publish", async ({ page }) => {
  await visit(page, `${PANEL}/photos`);
  const src = (await cards(page).nth(0).locator("img").getAttribute("src"))!.split("?")[0];
  for (const left of [1, 0]) {
    await cards(page).nth(0).getByRole("button").click();
    await editor(page).getByRole("button", { name: "Fotoğrafı sil" }).click();
    await page.getByRole("dialog", { name: "Fotoğraf silinsin mi?" }).getByRole("button", { name: "Fotoğrafı sil" }).click();
    await expect(cards(page)).toHaveCount(left);
  }
  await expect(page.getByText("Henüz fotoğraf yok")).toBeVisible();
  expect((await page.request.get(src)).status()).toBe(200); // the published page still shows it

  await visit(page, `${PANEL}/home?section=photos`);
  const heading = page.getByLabel("Başlık · Türkçe").or(page.getByLabel("Başlık", { exact: true })).first();
  await refill(heading, "Ekranın dışında.");
  await page.getByRole("button", { name: "Kaydet", exact: true }).click();
  await expect(page.getByText("Değişiklikler kaydedildi.")).toBeVisible();
  await publishAll(page);
  expect((await page.request.get(src)).status()).toBe(404);
});
