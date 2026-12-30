/* ============================================================
   Resizing for the image routes. A site image asked for at one of
   our widths (lib/image-sizes.ts) is scaled down to it and sent as
   WebP; it is never scaled up. sharp ships with Next.js.
   ============================================================ */
import "server-only";
import { IMAGE_QUALITY, isResizableType } from "@/lib/image-sizes";

export interface ImageBody {
  bytes: Uint8Array;
  contentType: string;
}

/**
 * `image` at `width`, or the image unchanged when it cannot be resized. `maxSide` limits the longer side,
 * also when no width is asked for.
 */
export async function resizeImage(image: ImageBody, width: number | null, maxSide?: number): Promise<ImageBody> {
  if ((width === null && maxSide === undefined) || !isResizableType(image.contentType)) return image;
  const { default: sharp } = await import("sharp");
  const bytes = await sharp(image.bytes, { failOn: "none" })
    .rotate()
    .resize({ width: Math.min(width ?? Infinity, maxSide ?? Infinity), height: maxSide, fit: "inside", withoutEnlargement: true })
    .webp({ quality: IMAGE_QUALITY })
    .toBuffer();
  return { bytes: new Uint8Array(bytes), contentType: "image/webp" };
}

/**
 * Cache policy of a resized copy. Its URL changes whenever the image does (versioned file names,
 * content-hashed uploads), so the CDN may keep a public one for 31 days instead of resizing it
 * again every hour. A project locked after it was public keeps its resized copies in the CDN
 * until they expire or the CDN cache is purged in Vercel (see media-access.ts).
 */
export function resizedCacheControl(cacheControl: string): string {
  return cacheControl.startsWith("public") ? "public, max-age=3600, s-maxage=2678400" : cacheControl;
}
