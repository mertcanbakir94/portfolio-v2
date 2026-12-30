/* ============================================================
   Pure helpers of "Fotoğraflar": what a photo's card says about
   it, and the part of it the editor changes.
   Client-safe: types only from the content model.
   ============================================================ */
import type { PanelLang } from "@/lib/cms/i18n";
import type { PhotoDetails, PhotoRecord } from "@/lib/cms/schema";
import { NO_GEAR } from "@/lib/photos";

export interface PhotoItem {
  photo: PhotoRecord;
  /** The published site shows the photo exactly as it is stored here. */
  isLive: boolean;
}

export type PhotoShape = "landscape" | "portrait" | "square";
export type PhotoState = "live" | "waiting" | "hidden";

export function detailsOf({ place, year, gear, hidden }: PhotoDetails): PhotoDetails {
  return { place: { tr: place.tr, en: place.en }, year, gear: { ...NO_GEAR, ...gear }, hidden };
}

export function isSameDetails(a: PhotoDetails, b: PhotoDetails): boolean {
  return JSON.stringify(detailsOf(a)) === JSON.stringify(detailsOf(b));
}

/** Whether a release shows the photo, with the same words. */
export function isLive(photo: PhotoRecord, published: readonly PhotoRecord[]): boolean {
  return published.some((entry) => entry.id === photo.id && isSameDetails(entry, photo));
}

/** "İstanbul, 2024": the words under the enlarged photo, in the panel's language where it has them. */
export function photoName(photo: PhotoDetails, lang: PanelLang): string {
  return [photo.place[lang] || photo.place.tr || photo.place.en, photo.year].filter(Boolean).join(", ");
}

/** Something is still to be written: the place, in either language, or the year. Not every file names a camera. */
export function lacksDetails({ place, year }: PhotoDetails): boolean {
  return [place.tr, place.en, year].some((value) => value.trim() === "");
}

export function shapeOf({ width, height }: { width: number; height: number }): PhotoShape {
  if (width === height) return "square";
  return width > height ? "landscape" : "portrait";
}

export function stateOf({ photo, isLive: live }: PhotoItem): PhotoState {
  if (photo.hidden) return "hidden";
  return live ? "live" : "waiting";
}
