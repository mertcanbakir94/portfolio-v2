/* ============================================================
   The sizes site images are served at. next/image builds each
   srcset from these widths (next.config.ts), and the image routes
   (/work/<slug>/<file>, /photos/<file>, /panel/media/file/<key>) resize only to
   them, so nobody can make the site render arbitrary sizes.
   Shared by next.config.ts, the image loader and the routes:
   no imports here (next.config.ts cannot follow them).
   ============================================================ */

/** Next.js's default device widths. */
export const DEVICE_SIZES = [640, 750, 828, 1080, 1200, 1920, 2048, 3840] as const;
/** Next.js's default widths for images narrower than the screen. */
export const IMAGE_SIZES = [32, 48, 64, 96, 128, 256, 384] as const;
/** The one quality images are encoded at (Next.js's default). */
export const IMAGE_QUALITY = 75;

const WIDTHS: ReadonlySet<number> = new Set<number>([...IMAGE_SIZES, ...DEVICE_SIZES]);

/** Raster formats the routes resize; SVG and GIF are always sent as they are. */
const RESIZABLE_TYPES: ReadonlySet<string> = new Set(["image/png", "image/jpeg", "image/webp", "image/avif"]);

export function isResizableType(contentType: string): boolean {
  return RESIZABLE_TYPES.has(contentType);
}

/** Paths the image routes serve: the only sources the loader sends a size to. */
const SITE_IMAGE = /^\/(?:work|photos|panel\/media\/file)\//;

/** Where the photographs of the home page are stored. Inside the site's own folder: never taken for a project's file (lib/site-content/protected-media.ts). */
export const PHOTO_FOLDER = "site/photos";

/** Longest side a photograph is sent at, in px: what a 4K screen shows of an enlarged landscape. */
export const PHOTO_SENT_MAX_SIDE = 2560;

export const isPhotoKey = (key: string): boolean => key.startsWith(`${PHOTO_FOLDER}/`);
/** The sizes the rows of the home page ask for: of every photograph, these are stored ready to send (lib/cms/services/photo-copies.ts). */
export const PHOTO_COPY_WIDTHS: readonly number[] = [384, 640, 750, 828];
/** Where a ready size is stored. Inside the photo folder, so the same rules apply to it. */
export const photoCopyKey = (key: string, width: number): string => `${PHOTO_FOLDER}/small/${key.slice(PHOTO_FOLDER.length + 1).replace(/\.[a-z0-9]+$/, "")}-${width}.webp`;
/** The ready sizes that belong to a stored file: none for anything but a photograph. */
export const photoCopyKeys = (key: string): string[] => (isPhotoKey(key) ? PHOTO_COPY_WIDTHS.map((width) => photoCopyKey(key, width)) : []);
/** The largest side a stored file may be sent at; undefined: no limit. */
export const maxSideOf = (key: string): number | undefined => (isPhotoKey(key) ? PHOTO_SENT_MAX_SIDE : undefined);

/**
 * True for a request that wants a photograph for anything but showing it on a page: its address opened in a tab,
 * or a script that fetches it. `dest` is the Sec-Fetch-Dest header, which only the browser can set; one that
 * doesn't send it is let through. This raises the bar: what a page shows can always be copied.
 */
export const isPhotoTakenOut = (key: string, dest: string | null): boolean => isPhotoKey(key) && dest !== null && dest !== "image";

/** The URL of `src` at `width`, for next/image's loader. Other sources are returned unchanged. */
export function sizedImageUrl(src: string, width: number): string {
  if (!SITE_IMAGE.test(src) || src.includes("?") || src.includes("#")) return src;
  return `${src}?w=${width}&q=${IMAGE_QUALITY}`;
}

/**
 * The size an image route was asked for. null: no size (send the file as it is).
 * "invalid": a size that is not one of ours (the route answers 400).
 */
export function requestedWidth(search: URLSearchParams): number | null | "invalid" {
  const w = search.get("w");
  const q = search.get("q");
  if (w === null && q === null) return null;
  if (w === null || !/^\d{1,4}$/.test(w) || !WIDTHS.has(Number(w))) return "invalid";
  if (q !== null && q !== String(IMAGE_QUALITY)) return "invalid";
  return Number(w);
}
