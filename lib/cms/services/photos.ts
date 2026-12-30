/* ============================================================
   "Fotoğraflar": the photographs of the home page. They are one
   document with their files beside it, apart from the media library.
   The site shuffles them on every visit, so their order here (newest
   first) is only the panel's.
   ============================================================ */
import { SINGLETON, listPhotos } from "@/lib/cms/content";
import { CmsError, parseInput } from "@/lib/cms/result";
import { LIMITS, photoDetailsSchema, photoSchema, photosSchema, type PhotoDetails, type PhotoGear, type PhotoRecord, type PhotoShot } from "@/lib/cms/schema";
import type { CmsStore } from "@/lib/cms/store/types";
import { PHOTO_FOLDER } from "@/lib/image-sizes";
import { NO_GEAR } from "@/lib/photos";
import { logActivity } from "./activity";
import { letGo, sha256, storageKey } from "./media";
import { storeCopies } from "./photo-copies";
import { preparePhoto } from "./photo-file";

const ID_HASH_LENGTH = 16;
/** The change log is written in the panel's main language. */
const UNNAMED = "Fotoğraf";

const subjectOf = (photo: PhotoDetails): string => photo.place.tr || photo.place.en || UNNAMED;

const GEAR_FIELDS = Object.keys(NO_GEAR) as (keyof PhotoGear)[];
/** In a fixed order: a stored document may hold its fields in another one. */
const gearValues = (gear: PhotoGear): string[] => GEAR_FIELDS.map((field) => gear[field]);

/** What was typed stays; only empty fields take what the file says. */
function fillGear(current: PhotoGear, read: PhotoGear): PhotoGear {
  return Object.fromEntries(GEAR_FIELDS.map((field) => [field, current[field] || read[field]])) as unknown as PhotoGear;
}

async function save(store: CmsStore, photos: readonly PhotoRecord[]): Promise<void> {
  await store.put("singletons", SINGLETON.photos, photosSchema.parse({ photos }));
}

/** When and how it was taken comes from the browser, which read it from the original file: the bytes no longer say it. */
export interface PhotoUpload extends Partial<PhotoShot> {
  /** The file name as the browser sent it; used for the storage key only. */
  name: string;
  bytes: Uint8Array;
}

/**
 * Add a photo in front of the others, with nothing written about it but when and how it was taken. The same file sent
 * again is not added twice; it only fills in what is still missing of that.
 */
export async function addPhoto(store: CmsStore, input: PhotoUpload, now: Date = new Date()): Promise<PhotoRecord> {
  const file = await preparePhoto(input.bytes);
  const id = `photo-${sha256(file.bytes).slice(0, ID_HASH_LENGTH)}`;
  const photos = await listPhotos(store);
  const same = photos.find((photo) => photo.id === id);
  const { year = "", gear = NO_GEAR } = input;
  if (same) return updatePhoto(store, id, { ...same, year: same.year || year, gear: fillGear(same.gear, gear) }, now);
  if (photos.length >= LIMITS.photos) throw new CmsError("conflict", `No more than ${LIMITS.photos} photos`, { photos: "full" });

  const key = storageKey(PHOTO_FOLDER, input.name, file.bytes, "jpg");
  const stored = { bytes: file.bytes, contentType: "image/jpeg" };
  const src = await store.putFile(key, stored);
  await storeCopies(store, key, stored);
  const empty = { en: "", tr: "" };
  const photo = photoSchema.parse({ id, src, key, width: file.width, height: file.height, place: empty, year, gear, hidden: false, updatedAt: now.toISOString() });
  await save(store, [photo, ...photos]);
  await logActivity(store, { area: "photo", action: "create", subject: UNNAMED }, now);
  return photo;
}

function sameDetails(a: PhotoDetails, b: PhotoDetails): boolean {
  const fields = (photo: PhotoDetails): unknown[] => [photo.place.tr, photo.place.en, photo.year, ...gearValues(photo.gear), photo.hidden];
  return JSON.stringify(fields(a)) === JSON.stringify(fields(b));
}

/**
 * Store what is written about a photo. An unchanged one is not logged. `expectedUpdatedAt` is the version
 * the editor started from: a photo saved elsewhere since then is not overwritten.
 */
export async function updatePhoto(store: CmsStore, id: string, input: unknown, now: Date = new Date(), expectedUpdatedAt?: string): Promise<PhotoRecord> {
  const photos = await listPhotos(store);
  const current = photos.find((photo) => photo.id === id);
  if (!current) throw new CmsError("notFound", `Missing photo: ${id}`);
  if (expectedUpdatedAt !== undefined && expectedUpdatedAt !== current.updatedAt) throw new CmsError("conflict", `Photo changed since it was opened: ${id}`);

  const details = parseInput(photoDetailsSchema, input);
  if (sameDetails(current, details)) return current;
  const next: PhotoRecord = { ...current, ...details, updatedAt: now.toISOString() };
  await save(store, photos.map((photo) => (photo.id === id ? next : photo)));
  await logActivity(store, { area: "photo", action: "update", subject: subjectOf(next) }, now);
  return next;
}

/** Delete a photo. While the published site still shows it, its file stays until the next publish. */
export async function deletePhoto(store: CmsStore, id: string, now: Date = new Date()): Promise<void> {
  const photos = await listPhotos(store);
  const photo = photos.find((entry) => entry.id === id);
  if (!photo) throw new CmsError("notFound", `Missing photo: ${id}`);
  await save(store, photos.filter((entry) => entry.id !== id));
  await letGo(store, [{ key: photo.key, url: photo.src }]);
  await logActivity(store, { area: "photo", action: "delete", subject: subjectOf(photo) }, now);
}
