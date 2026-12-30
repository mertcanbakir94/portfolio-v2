import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import sharp from "sharp";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { lensName, nameOf, parseShot } from "@/components/panel/photos/camera-info";
import { isLive, lacksDetails, photoName, shapeOf, stateOf } from "@/components/panel/photos/photo-model";
import { SINGLETON, ensureSeeded, getHomeDoc, listMedia, listPhotos } from "@/lib/cms/content";
import { TRANSLATIONS } from "@/lib/cms/i18n/translations";
import { LIMITS, type HomeRecord, type PhotoDetails, type PhotoGear, type PhotoRecord } from "@/lib/cms/schema";
import { buildSeed } from "@/lib/cms/seed";
import { listActivity } from "@/lib/cms/services/activity";
import { saveHome } from "@/lib/cms/services/home";
import { keepCopy, readCopy } from "@/lib/cms/services/photo-copies";
import { getOverview } from "@/lib/cms/services/overview";
import { addPhoto, deletePhoto, updatePhoto } from "@/lib/cms/services/photos";
import { getPublishState, publish } from "@/lib/cms/services/publish";
import { FileStore } from "@/lib/cms/store/file-store";
import { buildTranslationReport } from "@/lib/cms/translation-report";
import { getDict } from "@/lib/i18n/dictionary";
import { PHOTO_COPY_WIDTHS, photoCopyKey, photoCopyKeys } from "@/lib/image-sizes";
import { PHOTO_MAX_SIDE } from "@/lib/photo-limits";
import { NO_GEAR, PHOTOS, toView, visiblePhotos } from "@/lib/photos";
import { contentFromRelease, toPublicContent, withLocks } from "@/lib/site-content/build";
import { mediaProject } from "@/lib/site-content/protected-media";
import { resizeImage } from "@/lib/site-content/resize-image";

const FIRST = new Date("2026-12-24T09:00:00.000Z");
const LATER = new Date("2026-12-24T10:00:00.000Z");
const GEAR: PhotoGear = { camera: "Sony ILCE-7M4", lens: "FE 35mm F1.8", focalLength: "35" };
const DETAILS: PhotoDetails = { place: { tr: "İzmir", en: "Izmir" }, year: "2025", gear: NO_GEAR, hidden: false };

let dir: string;
let store: FileStore;

beforeEach(async () => {
  dir = await mkdtemp(path.join(os.tmpdir(), "cms-photos-test-"));
  store = new FileStore(dir, (key) => `/panel/media/file/${key}`);
  await ensureSeeded(store, () => buildSeed(path.join(process.cwd(), "public")));
});

afterEach(async () => {
  await rm(dir, { recursive: true, force: true });
});

const image = (width: number, height: number, background = "#336699") => sharp({ create: { width, height, channels: 3, background } });
const jpeg = async (width = 60, height = 40, background?: string): Promise<Uint8Array> => new Uint8Array(await image(width, height, background).jpeg().toBuffer());
const add = async (name = "Liman.jpg", background?: string): Promise<PhotoRecord> => addPhoto(store, { name, bytes: await jpeg(60, 40, background) }, FIRST);
const log = async (): Promise<string[]> => (await listActivity(store)).map(({ data }) => `${data.area}:${data.action}:${data.subject}`);

describe("adding a photo", () => {
  test("stores it in front, with its size, nothing written about it, and outside the media library", async () => {
    const media = (await listMedia(store)).length;
    const older = await add("a.jpg", "#ff0000");
    const photo = await add("Güneşli Liman.jpg");

    expect((await listPhotos(store)).map(({ id }) => id)).toEqual([photo.id, older.id]);
    expect(photo).toMatchObject({ width: 60, height: 40, year: "", place: { tr: "", en: "" }, hidden: false });
    expect(photo.key).toMatch(/^site\/photos\/gunesli-liman-[0-9a-f]{16}\.jpg$/);
    expect(await store.readFile(photo.key)).toMatchObject({ contentType: "image/jpeg" });
    expect(mediaProject(photo.src)).toBeNull(); // no project owns it, so no lock can hide it
    expect(await listMedia(store)).toHaveLength(media);
    expect(await log()).toEqual(["photo:create:Fotoğraf", "photo:create:Fotoğraf"]);
  });

  test("adds the same file once", async () => {
    const first = await add();
    expect(await add("another-name.jpg")).toEqual(first);
    expect(await listPhotos(store)).toHaveLength(1);
    expect(await log()).toHaveLength(1);
  });

  test("turns a photo upright, scales it down and drops the camera's data, the position included", async () => {
    const bytes = await image(3000, 2000)
      .jpeg()
      .withExif({ IFD0: { Copyright: "Someone" }, IFD3: { GPSLatitudeRef: "N", GPSLatitude: "38/1 25/1 0/1" } })
      .withMetadata({ orientation: 6 })
      .toBuffer();
    const photo = await addPhoto(store, { name: "raw.jpg", bytes: new Uint8Array(bytes) }, FIRST);

    const stored = await sharp((await store.readFile(photo.key))!.bytes).metadata();
    expect([stored.width, stored.height]).toEqual([photo.width, photo.height]);
    expect(photo.height).toBe(PHOTO_MAX_SIDE);
    expect(photo.width).toBeLessThan(photo.height);
    expect(stored.exif).toBeUndefined();
  });

  test("turns PNG and WebP into JPEG and refuses anything else", async () => {
    const png = await addPhoto(store, { name: "a.png", bytes: new Uint8Array(await image(30, 30).png().toBuffer()) }, FIRST);
    expect(png.key).toMatch(/\.jpg$/);
    const svg = new TextEncoder().encode('<svg xmlns="http://www.w3.org/2000/svg"/>');
    const broken = (await jpeg()).slice(0, 40);
    for (const bytes of [svg, broken, new Uint8Array(0), new TextEncoder().encode("hello")]) {
      await expect(addPhoto(store, { name: "x.jpg", bytes }, FIRST)).rejects.toMatchObject({ code: "unsupported" });
    }
    expect(await listPhotos(store)).toHaveLength(1);
  });

  test("stops at the limit", async () => {
    const photo = await add();
    const full = Array.from({ length: LIMITS.photos }, (_, i) => ({ ...photo, id: `photo-${i}` }));
    await store.put("singletons", SINGLETON.photos, { photos: full });
    await expect(add("b.jpg", "#ffffff")).rejects.toMatchObject({ code: "conflict" });
  });
});

/** A JPEG as a camera writes it, position and owner included. */
async function cameraJpeg(ifd0: Record<string, string>, details: Record<string, string>): Promise<ArrayBuffer> {
  const buffer = await image(60, 40)
    .jpeg()
    .withExif({ IFD0: { Artist: "Someone", ...ifd0 }, IFD2: details, IFD3: { GPSLatitudeRef: "N", GPSLatitude: "38/1 25/1 0/1" } })
    .toBuffer();
  return new Uint8Array(buffer).buffer;
}

describe("how a photo was taken", () => {
  test("is read from the file: year, camera, lens and focal length, and nothing else", async () => {
    const file = await cameraJpeg(
      { Make: "SONY", Model: "ILCE-7M4", DateTime: "2026:03:02 10:00:00" }, // when it was edited
      { DateTimeOriginal: "2025:06:01 14:03:22", LensModel: "FE 35mm F1.8", FNumber: "18/10", ExposureTime: "1/250", FocalLength: "350/10", ISOSpeedRatings: "100", BodySerialNumber: "1234567" },
    );
    expect(parseShot(file)).toEqual({ year: "2025", gear: GEAR });
  });

  test("stays empty where the file says nothing, or is no JPEG, cut short or damaged", async () => {
    const unknown = await cameraJpeg({ Model: "X100" }, { LensModel: "0.0 mm f/0.0", FocalLength: "0/0" });
    expect(parseShot(unknown)).toEqual({ year: "", gear: { ...NO_GEAR, camera: "X100" } });
    const file = await cameraJpeg({ Make: "SONY", Model: "ILCE-7M4" }, { LensModel: "FE 35mm F1.8" });
    const png = new Uint8Array(await image(5, 5).png().toBuffer()).buffer;
    for (const bytes of [new ArrayBuffer(0), png, new Uint8Array(await jpeg()).buffer, file.slice(0, 60)]) expect(parseShot(bytes)).toEqual({ year: "", gear: NO_GEAR });
    for (let length = 0; length < 700; length += 7) expect(() => parseShot(file.slice(0, length))).not.toThrow();
  });

  test("has no year when the camera's clock was not set, or only the date of an edit is known", async () => {
    for (const details of [{ DateTimeOriginal: "0000:00:00 00:00:00" }, { DateTimeOriginal: "    :  :     :  :  " }, { DateTimeDigitized: "2025:06:01 14:03:22" }] as Record<string, string>[]) {
      expect(parseShot(await cameraJpeg({ Model: "X100", DateTime: "2026:03:02 10:00:00" }, details)).year).toBe("");
    }
  });

  test("names the brand once", () => {
    expect(nameOf("NIKON CORPORATION", "NIKON Z 6_2")).toBe("Nikon Z 6_2");
    expect(nameOf("Canon", "Canon EOS R6")).toBe("Canon EOS R6");
    expect(nameOf("FUJIFILM", "X-M5")).toBe("Fujifilm X-M5");
    expect(nameOf("OM Digital Solutions", "OM-1")).toBe("OM-1");
    expect(nameOf("SONY", "")).toBe("");
  });

  test("keeps the lens to its brand and model", async () => {
    const lenses = [
      ["", "Tamron 28-75mm F/2.8 Di III VXD G2 A063", "Tamron 28-75mm F/2.8"],
      ["TAMRON", "E 28-75mm F2.8-2.8", "Tamron E 28-75mm F2.8-2.8"],
      ["SIGMA", "35mm F1.4 DG DN | Art 021", "Sigma 35mm F1.4"],
      ["Canon", "RF24-105mm F4 L IS USM", "Canon RF24-105mm F4"],
      ["FUJIFILM", "XF16-80mmF4 R OIS WR", "Fujifilm XF16-80mmF4"],
      ["Viltrox", "AF 35/1.7 XF", "Viltrox AF 35/1.7"],
      ["", "Viltrox AF 35/1.7 XF", "Viltrox AF 35/1.7"],
      ["----", "FE 35mm F1.8", "FE 35mm F1.8"],
      ["", "Summilux", "Summilux"],
      ["SONY", "----", ""],
    ];
    for (const [make, model, name] of lenses) expect(lensName(make, model)).toBe(name);
    const file = await cameraJpeg({ Model: "ILCE-7M4" }, { LensMake: "SIGMA", LensModel: "35mm F1.4 DG DN | Art 021" });
    expect(parseShot(file).gear.lens).toBe("Sigma 35mm F1.4");
  });

  test("is kept with the photo; the same file sent again only fills in what is missing", async () => {
    const bytes = await jpeg();
    const { id } = await addPhoto(store, { name: "a.jpg", bytes }, FIRST); // added before the panel read it
    await updatePhoto(store, id, { ...DETAILS, gear: { ...NO_GEAR, camera: "Sony α7 IV" } }, FIRST);
    const again = await addPhoto(store, { name: "a.jpg", bytes, year: "2024", gear: GEAR }, LATER); // the typed year stays
    expect(again).toMatchObject({ ...DETAILS, gear: { ...GEAR, camera: "Sony α7 IV" } });
    expect(await listPhotos(store)).toEqual([again]);
  });

  test("the year goes with a new photo, and into an empty field of a known one", async () => {
    const bytes = await jpeg();
    expect(await addPhoto(store, { name: "a.jpg", bytes, year: "2025" }, FIRST)).toMatchObject({ year: "2025", gear: NO_GEAR });
    const old = await add("b.jpg", "#123456");
    expect(old.year).toBe("");
    expect(await addPhoto(store, { name: "b.jpg", bytes: await jpeg(60, 40, "#123456"), year: "2023" }, LATER)).toMatchObject({ id: old.id, year: "2023" });
  });

  test("a photo stored before that can still be read, edited and published", async () => {
    const { gear: _none, ...old } = await add();
    await store.put("singletons", SINGLETON.photos, { photos: [old] });
    expect((await listPhotos(store))[0].gear).toEqual(NO_GEAR);
    expect((await publish(store, FIRST)).snapshot.photos?.[0].gear).toEqual(NO_GEAR);
    expect(isLive((await listPhotos(store))[0], [old as PhotoRecord])).toBe(true);
    expect(await updatePhoto(store, old.id, { ...DETAILS, gear: GEAR }, LATER)).toMatchObject({ gear: GEAR });
  });

  test("the site lists it with the unit, and leaves out what is unknown", () => {
    const photo = { src: "/a.jpg", width: 1, height: 1, place: DETAILS.place, year: "2025" };
    const lines = (gear?: PhotoGear) => toView({ ...photo, gear }, "tr").gear.map((line) => line.replaceAll("\u00a0", " "));
    expect(lines(GEAR)).toEqual(["Sony ILCE-7M4", "FE 35mm F1.8", "35 mm"]);
    expect(lines({ ...NO_GEAR, focalLength: "24-70 mm" })).toEqual(["24-70 mm"]);
    expect(lines(NO_GEAR)).toEqual([]);
    expect(lines()).toEqual([]);
  });
});

describe("editing a photo", () => {
  test("stores what was written, and logs it by its place", async () => {
    const { id } = await add();
    const saved = await updatePhoto(store, id, DETAILS, LATER);
    expect(saved).toMatchObject({ ...DETAILS, id, updatedAt: LATER.toISOString() });
    expect(await listPhotos(store)).toEqual([saved]);
    expect((await log())[0]).toBe("photo:update:İzmir");

    await updatePhoto(store, id, DETAILS, new Date());
    expect(await log()).toHaveLength(2); // nothing changed, nothing logged
  });

  test("cannot change the file, and names a wrong year", async () => {
    const photo = await add();
    expect(await updatePhoto(store, photo.id, { ...DETAILS, src: "/elsewhere.jpg", width: 1 }, LATER)).toMatchObject({ src: photo.src, width: photo.width });
    for (const year of ["25", "20255", "2o25"]) {
      const failure = await updatePhoto(store, photo.id, { ...DETAILS, year }, LATER).catch((error: unknown) => error);
      expect(failure).toMatchObject({ code: "validation" });
      expect((failure as { fieldErrors: Record<string, string> }).fieldErrors).toHaveProperty("year");
    }
  });

  test("does not overwrite a photo saved elsewhere, or one that is gone", async () => {
    const photo = await add();
    await updatePhoto(store, photo.id, DETAILS, LATER, photo.updatedAt);
    await expect(updatePhoto(store, photo.id, { ...DETAILS, year: "2024" }, LATER, photo.updatedAt)).rejects.toMatchObject({ code: "conflict" });
    await expect(updatePhoto(store, "photo-none", DETAILS)).rejects.toMatchObject({ code: "notFound" });
  });
});

describe("deleting a photo", () => {
  test("deletes the file at once when the site never showed it", async () => {
    const photo = await add();
    await deletePhoto(store, photo.id, LATER);
    expect(await listPhotos(store)).toEqual([]);
    expect(await store.readFile(photo.key)).toBeNull();
    await expect(deletePhoto(store, photo.id)).rejects.toMatchObject({ code: "notFound" });
  });

  test("keeps a published file until the next publish", async () => {
    const photo = await add();
    await publish(store, FIRST);
    await deletePhoto(store, photo.id, LATER);
    expect(await store.readFile(photo.key)).not.toBeNull();
    await publish(store, new Date("2026-12-24T11:00:00.000Z"));
    expect(await store.readFile(photo.key)).toBeNull();
  });

  test("keeps the file of a photo that was deleted and added again, even while it is hidden", async () => {
    const photo = await add();
    await publish(store, FIRST);
    await deletePhoto(store, photo.id, LATER);
    await add();
    await updatePhoto(store, photo.id, { ...DETAILS, hidden: true }, LATER);
    await publish(store, new Date("2026-12-24T11:00:00.000Z"));
    expect(await store.readFile(photo.key)).not.toBeNull();
  });
});

describe("the small sizes of a photo", () => {
  const addLarge = async (name = "a.jpg", background?: string) => addPhoto(store, { name, bytes: await jpeg(1800, 1200, background) }, FIRST);
  /** As a photo added before its sizes were stored. */
  const addOld = async (name?: string, background?: string) => {
    const photo = await addLarge(name, background);
    for (const key of photoCopyKeys(photo.key)) await store.removeFile(key);
    return photo;
  };
  const made = async (key: string, width: number) => resizeImage((await store.readFile(key))!, width);

  test("are stored with a new photo, the same as when made from its file", async () => {
    const { key } = await addLarge();
    expect(photoCopyKey(key, 640)).toMatch(/^site\/photos\/small\/a-[0-9a-f]{16}-640\.webp$/);
    for (const width of PHOTO_COPY_WIDTHS) {
      const copy = (await readCopy(store, key, width))!;
      expect((await sharp(copy.bytes).metadata()).width).toBe(width);
      expect(copy).toEqual(await made(key, width));
    }
  });

  test("are not looked for at other sizes or for other images", async () => {
    const { key } = await addLarge();
    const read = vi.spyOn(store, "readFile");
    expect([await readCopy(store, key, 1080), await readCopy(store, key, null), await readCopy(store, "swipix/a.jpg", 640)]).toEqual([null, null, null]);
    expect(read).not.toHaveBeenCalled();
    expect(photoCopyKeys("swipix/a.jpg")).toEqual([]);
  });

  test("a photo added before keeps a size once it is made; one that fails does not stop the others", async () => {
    const [a, b] = [await addOld("a.jpg"), await addOld("b.jpg", "#aa3300")];
    const image = await made(a.key, 640);
    const put = vi.spyOn(store, "putFile").mockRejectedValueOnce(new Error("timeout"));
    const kept = await Promise.allSettled([keepCopy(store, a.key, 640, image), keepCopy(store, b.key, 640, image)]);
    expect(kept.map(({ status }) => status)).toEqual(["rejected", "fulfilled"]);
    put.mockRestore();
    expect(await readCopy(store, a.key, 640)).toBeNull();
    await keepCopy(store, a.key, 640, image);
    expect(await readCopy(store, a.key, 640)).toEqual(image);
    expect(await readCopy(store, a.key, 384)).toBeNull();
  });

  test("go with their photo, and are not kept for one that is gone, made up, or asked for large", async () => {
    const { id, key } = await addLarge();
    const image = await made(key, 640);
    await deletePhoto(store, id, LATER);
    for (const gone of [key, "site/photos/none.jpg"]) await keepCopy(store, gone, 640, image); // the photo was deleted while its size waited
    for (const copy of photoCopyKeys(key)) expect(await store.readFile(copy)).toBeNull();
    expect(await store.readFile(photoCopyKey("site/photos/none.jpg", 640))).toBeNull();
    const other = await addOld("b.jpg", "#aa3300");
    await keepCopy(store, other.key, 1080, image);
    expect(await store.readFile(photoCopyKey(other.key, 1080))).toBeNull();
  });
});

describe("publishing photos", () => {
  test("a description stored before the field was removed is dropped, without counting as a change", async () => {
    const { id } = await add();
    await updatePhoto(store, id, DETAILS, LATER);
    const release = await publish(store, LATER);
    const described = (photo: PhotoRecord) => ({ ...photo, alt: { tr: "Bir liman", en: "A harbour" } });
    await store.put("singletons", SINGLETON.photos, { photos: (await listPhotos(store)).map(described) });
    const old = { ...release, snapshot: { ...release.snapshot, photos: release.snapshot.photos?.map(described) } };

    const [photo] = await listPhotos(store);
    expect(photo).not.toHaveProperty("alt");
    expect(isLive(photo, old.snapshot.photos ?? [])).toBe(true);
    expect((await updatePhoto(store, id, { ...DETAILS }, new Date())).updatedAt).toBe(photo.updatedAt);
    expect(contentFromRelease(old).photos[0]).not.toHaveProperty("alt");
    expect(toView(contentFromRelease(old).photos[0], "tr").alt).toBe("İzmir, 2025");
  });

  test("puts the shown ones on the site, and counts every change as waiting", async () => {
    const shown = await add();
    const kept = await add("b.jpg", "#000000");
    await updatePhoto(store, shown.id, DETAILS, LATER);
    await updatePhoto(store, kept.id, { ...DETAILS, hidden: true }, LATER);
    expect((await getPublishState(store)).pendingChanges).toBe(4);

    const release = await publish(store, LATER);
    const { photos } = contentFromRelease(release);
    expect(photos).toEqual([{ src: shown.src, width: 60, height: 40, place: DETAILS.place, year: "2025", gear: NO_GEAR }]);
    expect(visiblePhotos(photos, true)).toHaveLength(1);
    expect(toPublicContent(withLocks(contentFromRelease(release), {}))).not.toHaveProperty("photos");
  });

  test("with none published, or a release from before the panel had photos, nothing shows on the live site", async () => {
    const release = await publish(store);
    expect(contentFromRelease(release).photos).toBe(PHOTOS);
    const { photos: _none, ...before } = release.snapshot;
    expect(visiblePhotos(contentFromRelease({ ...release, snapshot: before }).photos, true)).toEqual([]);
  });

  test("a photo with nothing written about it still has a name for screen readers", () => {
    const photo = { src: "/a.jpg", width: 1, height: 1, place: { tr: "", en: "" }, year: "" };
    expect(toView(photo, "tr")).toMatchObject({ alt: "Fotoğraf", caption: "" });
    expect(toView({ ...photo, place: { tr: "Kaş", en: "" }, year: "2024" }, "en")).toMatchObject({ alt: "Kaş, 2024", caption: "Kaş, 2024" });
  });
});

describe("the section's heading and lead", () => {
  /** A home page document saved before the site had the section. */
  async function storeOldHome(): Promise<void> {
    const { data } = await getHomeDoc(store);
    const { photos: _none, ...sections } = data.sections;
    await store.put("singletons", SINGLETON.home, { ...data, sections } as HomeRecord);
  }

  test("an older home page document shows the site's copy, can be published, and saves without a false change", async () => {
    await storeOldHome();
    const { data } = await getHomeDoc(store);
    expect(data.sections.photos.title).toEqual({ tr: getDict("tr").photos.title, en: getDict("en").photos.title });
    expect((await publish(store, FIRST)).snapshot.home.sections.photos).toEqual(data.sections.photos);

    const hero = { ...data.sections.hero, lead: { tr: "Yeni", en: "New" } };
    await saveHome(store, { ...data, sections: { ...data.sections, hero } }, LATER);
    expect((await log())[0]).toBe("home:update:Hero");
  });
});

describe("missing translations", () => {
  test("the report and the overview name the photo and link to its editor", async () => {
    const { id } = await add();
    await updatePhoto(store, id, { ...DETAILS, place: { tr: "İzmir", en: "" } }, LATER);
    const photos = await listPhotos(store);
    const report = buildTranslationReport({ home: (await getHomeDoc(store)).data, projects: [], roles: [], photos, settings: {} as never }, "tr", TRANSLATIONS.tr.report);
    expect(report.areas.find((area) => area.id === "photos")).toMatchObject({
      title: "Fotoğraflar",
      gaps: [{ label: "İzmir · Yer", missing: "en", href: `/photos?photo=${id}` }],
    });
    expect((await getOverview(store)).coverage.find(({ area }) => area === "photos")?.percent).toEqual({ tr: 100, en: 0 });
  });
});

describe("a photo's card", () => {
  test("says what it is and whether the site shows it as it is", async () => {
    const photo = await updatePhoto(store, (await add()).id, DETAILS, LATER);
    const { snapshot } = await publish(store, LATER);
    expect(photoName(photo, "en")).toBe("Izmir, 2025");
    expect(shapeOf(photo)).toBe("landscape");
    expect(isLive(photo, snapshot.photos ?? [])).toBe(true);
    expect(isLive({ ...photo, year: "2024" }, snapshot.photos ?? [])).toBe(false);
    expect(stateOf({ photo: { ...photo, hidden: true }, isLive: false })).toBe("hidden");
    expect(lacksDetails(photo)).toBe(false);
    expect(lacksDetails({ ...photo, place: { tr: "x", en: " " } })).toBe(true);
  });
});
