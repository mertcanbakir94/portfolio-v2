/* ============================================================
   The photographs on the home page (components/sections/photos.tsx).
   They are added in the panel ("Fotoğraflar"). Until one is
   published, the placeholders below stand in: their files live in
   assets/photos and are served, resized, at /photos/<file>
   (app/photos/[file]/route.ts).
   ============================================================ */
import type { Locale } from "@/lib/i18n/config";

type Text = Record<Locale, string>;

/** What a photo was taken with. */
export interface Gear {
  camera: string;
  lens: string;
  /** in mm, without the unit: "35" */
  focalLength: string;
}
export const NO_GEAR: Gear = { camera: "", lens: "", focalLength: "" };

export interface Photo {
  src: string;
  /** size of the file in px: the photo is always shown whole, in its own shape */
  width: number;
  height: number;
  /** shown in the full-screen viewer only */
  place: Text;
  year: string;
  /** what it was taken with, listed below the place and year */
  gear?: Gear;
  /** stands in until a real photograph takes its place; never shown on the live site */
  placeholder?: boolean;
}

/** What the browser needs of a photo, in one language. */
export interface PhotoView {
  src: string;
  width: number;
  height: number;
  /** what a screen reader hears: the caption, or that it is a photograph */
  alt: string;
  caption: string;
  /** below the caption: the camera, the lens and the focal length, one line each. What is unknown is left out. */
  gear: string[];
}

const LANDSCAPE = { width: 960, height: 640 };
const PORTRAIT = { width: 640, height: 960 };

const placeholder = (n: number, size: { width: number; height: number }): Photo => ({
  src: `/photos/placeholder-${String(n).padStart(2, "0")}.jpg`,
  ...size,
  place: { en: "Place name, year", tr: "Yer adı, yıl" },
  year: "",
  placeholder: true,
});

/** Their order here doesn't matter: every visit gets its own (shuffleForRows). */
export const PHOTOS: readonly Photo[] = [
  placeholder(1, LANDSCAPE),
  placeholder(2, PORTRAIT),
  placeholder(3, LANDSCAPE),
  placeholder(4, PORTRAIT),
  placeholder(5, LANDSCAPE),
  placeholder(6, PORTRAIT),
  placeholder(7, LANDSCAPE),
  placeholder(8, PORTRAIT),
  placeholder(9, LANDSCAPE),
  placeholder(10, LANDSCAPE),
];

/** The photos to show: placeholders are for development, tests and previews, never for the live site. */
export function visiblePhotos(photos: readonly Photo[], isLive: boolean): Photo[] {
  return photos.filter((photo) => !(isLive && photo.placeholder));
}

/** What a screen reader hears for a photo with no place and year yet. */
const UNNAMED: Text = { en: "Photograph", tr: "Fotoğraf" };

/** "Sony ILCE-7M4", "FE 35mm F1.8" and "35 mm". A bare number gets its unit; anything else typed in the panel is shown as it is. */
export function gearLines({ camera, lens, focalLength }: Gear): string[] {
  return [camera, lens, /^[\d.,]+$/.test(focalLength) ? `${focalLength}\u00a0mm` : focalLength].filter(Boolean);
}

export function toView(photo: Photo, locale: Locale): PhotoView {
  const { src, width, height, place, year, gear } = photo;
  const name = place[locale] || place[locale === "tr" ? "en" : "tr"]; // a place name reads the same in most languages
  const caption = [name, year].filter(Boolean).join(", ");
  return { src, width, height, alt: caption || UNNAMED[locale], caption, gear: gearLines(gear ?? NO_GEAR) };
}

function shuffled<T>(items: readonly T[], random: () => number): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

/**
 * A random order, as indexes into `photos`, for splitRows() to cut in two: no photo is in both rows.
 * Landscapes and portraits are dealt evenly, so that neither row turns out much shorter than the other
 * and repeats itself sooner.
 */
export function shuffleForRows(photos: readonly { width: number; height: number }[], random: () => number = Math.random): number[] {
  const order = shuffled([...photos.keys()], random);
  const isPortrait = (index: number) => photos[index].width < photos[index].height;
  const dealt = [...order.filter((index) => !isPortrait(index)), ...order.filter(isPortrait)];
  return [0, 1].flatMap((row) => shuffled(dealt.filter((_, i) => i % 2 === row), random));
}

/** Two rows of (nearly) equal length; the upper one takes the odd photo. */
export function splitRows<T>(items: readonly T[]): T[][] {
  const half = Math.ceil(items.length / 2);
  return [items.slice(0, half), items.slice(half)].filter((row) => row.length > 0);
}

/** How many copies of a set of photos keep a row full while it slides by exactly one set. */
export function copiesFor(rowWidth: number, setWidth: number): number {
  return setWidth > 0 ? Math.ceil(rowWidth / setWidth) + 1 : MIN_COPIES;
}
export const MIN_COPIES = 2;
