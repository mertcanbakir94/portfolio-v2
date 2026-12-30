import { NextResponse, after } from "next/server";
import { MEDIA_MIME_TYPES } from "@/lib/cms/schema";
import { keepCopy, readCopy } from "@/lib/cms/services/photo-copies";
import { getStore } from "@/lib/cms/store";
import { isSafeFileKey } from "@/lib/cms/store/types";
import { isPhotoKey, maxSideOf, requestedWidth } from "@/lib/image-sizes";
import { clipPart, isClipType } from "@/lib/site-content/clip-response";
import { mediaAccess, mediaCacheControl } from "@/lib/site-content/media-access";
import { resizeImage, resizedCacheControl } from "@/lib/site-content/resize-image";

function notFound(): NextResponse {
  return new NextResponse(null, { status: 404, headers: { "Cache-Control": "no-store" } });
}

/**
 * Serves files uploaded through the panel (local files, or Supabase in production).
 * Site images need no session, except those of a locked case study: they go only to
 * visitors who unlocked it and to the owner (lib/site-content/media-access.ts).
 * The photographs of the home page are always sent as a resized copy, never as the stored file (PHOTO_SENT_MAX_SIDE).
 * SVGs are sent with a sandboxing policy: opened directly, any script inside cannot run.
 */
export async function GET(request: Request, { params }: { params: Promise<{ key: string[] }> }): Promise<Response> {
  const { key: segments } = await params;
  const key = segments.join("/");
  if (!isSafeFileKey(key)) return notFound();
  // ?w=<width>&q=<quality>: the size next/image asked for (lib/image-loader.ts)
  const width = requestedWidth(new URL(request.url).searchParams);
  if (width === "invalid") return new NextResponse(null, { status: 400, headers: { "Cache-Control": "no-store" } });

  const access = await mediaAccess(`/panel/media/file/${key}`);
  if (access === "denied") return notFound();

  const store = getStore();
  const copy = await readCopy(store, key, width);
  const file = copy ?? (await store.readFile(key));
  if (!file || !(MEDIA_MIME_TYPES as readonly string[]).includes(file.contentType)) return notFound();

  const maxSide = maxSideOf(key);
  const image = copy ?? (await resizeImage({ bytes: new Uint8Array(file.bytes), contentType: file.contentType }, width, maxSide));
  if (!copy) after(() => keepCopy(store, key, width, image));
  const cacheControl = mediaCacheControl(access);
  const clip = isClipType(file.contentType) ? clipPart(image.bytes, request.headers.get("range")) : null;
  if (clip?.status === 416) return new NextResponse(null, clip);

  const body = clip?.body ?? image.bytes;
  return new NextResponse(Buffer.from(body), {
    status: clip?.status ?? 200,
    headers: {
      "Content-Type": image.contentType,
      "Content-Length": String(body.byteLength),
      ...clip?.headers,
      "Cache-Control": width === null && maxSide === undefined ? cacheControl : resizedCacheControl(cacheControl),
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; sandbox",
      "Cross-Origin-Resource-Policy": "same-site",
      "Content-Disposition": "inline",
      // proxy.ts turns some requests for a photo away: a browser must ask again instead of using its copy
      ...(isPhotoKey(key) ? { Vary: "Sec-Fetch-Dest" } : {}),
    },
  });
}
