/* ============================================================
   When a photo was taken (the year only) and with what (camera,
   lens, focal length), read from the file before shrink.ts redraws
   it: redrawing leaves out everything the camera wrote. The
   position, the serial numbers and the owner are never looked at.
   JPEG only: that is what cameras and photo editors export.
   ============================================================ */
import type { PhotoShot } from "@/lib/cms/schema";
import { PHOTO_FOCAL_MAX, PHOTO_GEAR_MAX } from "@/lib/photo-limits";
import { NO_GEAR } from "@/lib/photos";

/** The camera's block comes first in the file and is at most 64 KB; other blocks may sit before it. */
const HEAD_BYTES = 256 * 1024;

const JPEG_START = 0xffd8;
const APP1 = 0xffe1;
const IMAGE_DATA = 0xffda;
const EXIF_NAME = "Exif\0\0";
const LITTLE_ENDIAN = 0x4949;
const TIFF_MAGIC = 42;
const ENTRY_BYTES = 12;
const TYPE = { ascii: 2, rational: 5 } as const;
const TAG = { make: 0x010f, model: 0x0110, details: 0x8769, taken: 0x9003, focalLength: 0x920a, lensMake: 0xa433, lens: 0xa434 } as const;

function ascii(view: DataView, start: number, length: number): string {
  let result = "";
  for (let i = start; i < start + length; i++) result += String.fromCharCode(view.getUint8(i));
  return result;
}

/** The TIFF block inside the JPEG's EXIF segment. */
function findExif(file: DataView): DataView | null {
  if (file.getUint16(0) !== JPEG_START) return null;
  let at = 2;
  for (;;) {
    const marker = file.getUint16(at);
    if (marker < 0xff00 || marker === IMAGE_DATA) return null;
    const length = file.getUint16(at + 2);
    if (marker === APP1 && length > EXIF_NAME.length + 2 && ascii(file, at + 4, EXIF_NAME.length) === EXIF_NAME) {
      const start = at + 4 + EXIF_NAME.length;
      return new DataView(file.buffer, file.byteOffset + start, Math.min(length - 2 - EXIF_NAME.length, file.byteLength - start));
    }
    at += 2 + length;
  }
}

/** The entries of one directory: the position of each tag's 12 bytes. */
function readDirectory(tiff: DataView, at: number, little: boolean): Map<number, number> {
  const count = tiff.getUint16(at, little);
  return new Map(Array.from({ length: count }, (_, i) => at + 2 + i * ENTRY_BYTES).map((entry) => [tiff.getUint16(entry, little), entry]));
}

function readText(tiff: DataView, entry: number | undefined, little: boolean): string {
  if (entry === undefined || tiff.getUint16(entry + 2, little) !== TYPE.ascii) return "";
  const length = tiff.getUint32(entry + 4, little);
  const start = length <= 4 ? entry + 8 : tiff.getUint32(entry + 8, little);
  const [value] = ascii(tiff, start, length).split("\0");
  return value.replace(/\s+/g, " ").trim();
}

/** A fraction as a number; 0 when the entry is missing or empty. */
function readFraction(tiff: DataView, entry: number | undefined, little: boolean): number {
  if (entry === undefined || tiff.getUint16(entry + 2, little) !== TYPE.rational) return 0;
  const at = tiff.getUint32(entry + 8, little);
  const value = tiff.getUint32(at, little) / tiff.getUint32(at + 4, little);
  return Number.isFinite(value) ? value : 0;
}

const oneDecimal = (value: number): string => (value > 0 ? String(Math.round(value * 10) / 10) : "");

/** "SONY" → "Sony"; short names such as "DJI" stay as they are. */
const brandOf = (make: string): string => {
  const [brand = ""] = make.split(" ");
  return brand.length > 3 && brand === brand.toUpperCase() ? brand[0] + brand.slice(1).toLowerCase() : brand;
};

/** "NIKON CORPORATION" and "NIKON Z 6" → "Nikon Z 6": the brand once, in front of the model. */
export function nameOf(make: string, model: string): string {
  const brand = brandOf(make);
  if (!brand || !model) return model;
  if (!model.toLowerCase().startsWith(brand.toLowerCase())) return `${brand} ${model}`;
  const rest = model.slice(brand.length);
  return rest.startsWith(" ") ? brand + rest : model;
}

/** Cameras write "----" or "0.0 mm f/0.0" when they don't know the lens. */
const isKnown = (lens: string): boolean => /[1-9a-z]/i.test(lens.replace(/mm|f\//gi, ""));

/** Everything up to the aperture; the letters after it name coatings, motors and versions. */
const LENS_NAME = /^.*?\d\s*(?:mm\s*f\/?|\/)\d+(?:\.\d+)?(?:-\d+(?:\.\d+)?)?/i;

/** "Tamron 28-75mm F/2.8 Di III VXD G2 A063" → "Tamron 28-75mm F/2.8". */
export function lensName(make: string, model: string): string {
  if (!isKnown(model)) return "";
  const [name] = LENS_NAME.exec(model) ?? [model];
  return nameOf(isKnown(make) ? make : "", name);
}

/** "2025:06:01 14:03:22" → "2025"; a camera without a set clock writes zeros or blanks. */
const yearOf = (date: string): string => /^(?!0000)(\d{4}):/.exec(date)?.[1] ?? "";

const NOTHING: PhotoShot = { year: "", gear: NO_GEAR };

/**
 * What the bytes at the start of a photo say; empty where they say nothing. The year comes from the moment the
 * photo was taken only: the file's other dates change when it is edited or exported.
 */
export function parseShot(bytes: ArrayBuffer): PhotoShot {
  try {
    const tiff = findExif(new DataView(bytes));
    if (!tiff) return NOTHING;
    const little = tiff.getUint16(0) === LITTLE_ENDIAN;
    if (tiff.getUint16(2, little) !== TIFF_MAGIC) return NOTHING;
    const main = readDirectory(tiff, tiff.getUint32(4, little), little);
    const link = main.get(TAG.details);
    const details = link === undefined ? new Map<number, number>() : readDirectory(tiff, tiff.getUint32(link + 8, little), little);
    return {
      year: yearOf(readText(tiff, details.get(TAG.taken), little)),
      gear: {
        camera: nameOf(readText(tiff, main.get(TAG.make), little), readText(tiff, main.get(TAG.model), little)).slice(0, PHOTO_GEAR_MAX),
        lens: lensName(readText(tiff, details.get(TAG.lensMake), little), readText(tiff, details.get(TAG.lens), little)).slice(0, PHOTO_GEAR_MAX),
        focalLength: oneDecimal(readFraction(tiff, details.get(TAG.focalLength), little)).slice(0, PHOTO_FOCAL_MAX),
      },
    };
  } catch {
    return NOTHING; // cut short or damaged: the photo itself may still be fine
  }
}

export async function readShot(file: Blob): Promise<PhotoShot> {
  try {
    return parseShot(await file.slice(0, HEAD_BYTES).arrayBuffer());
  } catch {
    return NOTHING;
  }
}
