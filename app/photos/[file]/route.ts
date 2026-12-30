/* The photographs of the home page, at /photos/<file>: read from assets/photos and scaled down to
   the width next/image asks for, like the project images (app/work/[slug]/[file]/route.ts). */
import { readFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { requestedWidth } from "@/lib/image-sizes";
import { mediaCacheControl } from "@/lib/site-content/media-access";
import { resizeImage, resizedCacheControl } from "@/lib/site-content/resize-image";

const PHOTO_DIR = path.join(process.cwd(), "assets", "photos");
const FILE = /^[a-z0-9][a-z0-9-]{0,100}\.(jpg|webp|avif)$/;
const CONTENT_TYPES: Record<string, string> = { jpg: "image/jpeg", webp: "image/webp", avif: "image/avif" };

const empty = (status: 400 | 404) => new NextResponse(null, { status, headers: { "Cache-Control": "no-store" } });

export async function GET(request: Request, { params }: { params: Promise<{ file: string }> }): Promise<Response> {
  const { file } = await params;
  const extension = FILE.exec(file)?.[1];
  if (!extension) return empty(404);
  const width = requestedWidth(new URL(request.url).searchParams);
  if (width === "invalid") return empty(400);

  let bytes: Buffer;
  try {
    bytes = await readFile(path.join(PHOTO_DIR, file));
  } catch {
    return empty(404);
  }

  const image = await resizeImage({ bytes: new Uint8Array(bytes), contentType: CONTENT_TYPES[extension] }, width);
  const cacheControl = mediaCacheControl("public");
  return new NextResponse(Buffer.from(image.bytes), {
    headers: {
      "Content-Type": image.contentType,
      "Content-Length": String(image.bytes.byteLength),
      "Cache-Control": width === null ? cacheControl : resizedCacheControl(cacheControl),
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; sandbox",
      "Cross-Origin-Resource-Policy": "same-site",
      "Content-Disposition": "inline",
    },
  });
}
