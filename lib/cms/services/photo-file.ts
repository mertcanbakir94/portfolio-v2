/* ============================================================
   The file of a photograph as the site keeps it: a JPEG no larger
   than a big screen needs, upright, in sRGB, and without what the
   camera wrote into it (GPS position, serial number, owner). The
   browser already sends it like that (components/panel/photos/
   shrink.ts); this is the check on the server's side.
   ============================================================ */
import { CmsError } from "@/lib/cms/result";
import { MEDIA_MAX_BYTES } from "@/lib/cms/schema";
import { PHOTO_MAX_SIDE } from "@/lib/photo-limits";
import { detectMedia } from "./media";

const JPEG_QUALITY = 88;

export interface PhotoFile {
  bytes: Uint8Array;
  width: number;
  height: number;
}

export async function preparePhoto(input: Uint8Array): Promise<PhotoFile> {
  if (input.byteLength > MEDIA_MAX_BYTES) throw new CmsError("tooLarge");
  const mime = detectMedia(input)?.mime;
  if (!mime || mime === "image/svg+xml" || mime === "video/mp4") throw new CmsError("unsupported");

  const { default: sharp } = await import("sharp"); // ships with Next.js, as in lib/site-content/resize-image.ts
  try {
    const meta = await sharp(input).metadata();
    const isUpright = (meta.orientation ?? 1) === 1;
    const isClean = !meta.exif && !meta.xmp && !meta.iptc;
    if (mime === "image/jpeg" && isUpright && isClean && Math.max(meta.width, meta.height) <= PHOTO_MAX_SIDE) {
      return { bytes: input, width: meta.width, height: meta.height };
    }
    const { data, info } = await sharp(input)
      .rotate()
      .resize({ width: PHOTO_MAX_SIDE, height: PHOTO_MAX_SIDE, fit: "inside", withoutEnlargement: true })
      .flatten({ background: "#ffffff" })
      .jpeg({ quality: JPEG_QUALITY })
      .toBuffer({ resolveWithObject: true });
    return { bytes: new Uint8Array(data), width: info.width, height: info.height };
  } catch {
    throw new CmsError("unsupported"); // starts like an image but cannot be decoded
  }
}
