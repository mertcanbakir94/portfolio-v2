/* ============================================================
   Images and short clips that ship with the site, at /work/<slug>/<file>. They
   live in assets/work (not public/) so a locked case study's
   images are not handed to anyone who guesses a file name: see
   lib/site-content/media-access.ts.
   ============================================================ */
import { readFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { requestedWidth } from "@/lib/image-sizes";
import { clipPart, isClipType } from "@/lib/site-content/clip-response";
import { mediaAccess, mediaCacheControl } from "@/lib/site-content/media-access";
import { resizeImage, resizedCacheControl } from "@/lib/site-content/resize-image";

const ASSET_DIR = path.join(process.cwd(), "assets", "work");
const SLUG = /^[a-z0-9][a-z0-9-]{0,79}$/;
const FILE = /^[A-Za-z0-9][A-Za-z0-9._-]{0,150}$/;

const CONTENT_TYPES: Record<string, string> = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".avif": "image/avif",
  ".gif": "image/gif",
  ".svg": "image/svg+xml",
  ".mp4": "video/mp4",
};

function notFound(): NextResponse {
  return new NextResponse(null, { status: 404, headers: { "Cache-Control": "no-store" } });
}

function badRequest(): NextResponse {
  return new NextResponse(null, { status: 400, headers: { "Cache-Control": "no-store" } });
}

export async function GET(request: Request, { params }: { params: Promise<{ slug: string; file: string }> }): Promise<Response> {
  const { slug, file } = await params;
  const contentType = CONTENT_TYPES[path.extname(file).toLowerCase()];
  if (!SLUG.test(slug) || !FILE.test(file) || file.includes("..") || !contentType) return notFound();
  // ?w=<width>&q=<quality>: the size next/image asked for (lib/image-loader.ts)
  const width = requestedWidth(new URL(request.url).searchParams);
  if (width === "invalid") return badRequest();

  const access = await mediaAccess(`/work/${slug}/${file}`);
  if (access === "denied") return notFound();

  let bytes: Buffer;
  try {
    bytes = await readFile(path.join(ASSET_DIR, slug, file));
  } catch {
    return notFound();
  }

  const image = await resizeImage({ bytes: new Uint8Array(bytes), contentType }, width);
  const cacheControl = mediaCacheControl(access);
  const clip = isClipType(contentType) ? clipPart(image.bytes, request.headers.get("range")) : null;
  if (clip?.status === 416) return new NextResponse(null, clip);

  const body = clip?.body ?? image.bytes;
  return new NextResponse(Buffer.from(body), {
    status: clip?.status ?? 200,
    headers: {
      "Content-Type": image.contentType,
      "Content-Length": String(body.byteLength),
      ...clip?.headers,
      "Cache-Control": width === null ? cacheControl : resizedCacheControl(cacheControl),
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; sandbox",
      "Cross-Origin-Resource-Policy": "same-site",
      "Content-Disposition": "inline",
    },
  });
}
