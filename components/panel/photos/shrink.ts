/* ============================================================
   A photo straight from the camera is 10–30 MB, more than the
   server takes in one request. The browser scales it down first;
   redrawing it also leaves out the camera's data (GPS position,
   serial number) and turns it upright. The server checks both
   again (lib/cms/services/photo-file.ts).
   ============================================================ */
import { PHOTO_MAX_SIDE } from "@/lib/photo-limits";

/** Tried in turn until the file fits; the first one is enough for nearly every photo. */
const QUALITIES = [0.9, 0.8, 0.65] as const;
/** Vercel refuses a request over 4.5 MB; this leaves room for the rest of the form. */
const MAX_REQUEST_BYTES = 4 * 1024 * 1024;

function toJpeg(canvas: HTMLCanvasElement, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
}

/** The photo as a JPEG ready to send, or null when the browser cannot open the file. */
export async function shrinkPhoto(file: File): Promise<File | null> {
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    return null;
  }
  const scale = Math.min(1, PHOTO_MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const context = canvas.getContext("2d");
  if (!context) {
    bitmap.close();
    return null;
  }
  context.fillStyle = "#fff"; // under a transparent PNG
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.imageSmoothingQuality = "high";
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();

  let blob: Blob | null = null;
  for (const quality of QUALITIES) {
    blob = await toJpeg(canvas, quality);
    if (blob && blob.size <= MAX_REQUEST_BYTES) break;
  }
  return blob ? new File([blob], file.name, { type: "image/jpeg" }) : null;
}
