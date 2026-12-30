/* ============================================================
   How both file routes send a clip. Safari plays a video only from
   a server that answers byte ranges, and Vercel's CDN must stay out
   of it: it would keep the whole file and answer every later range
   request with it, which Safari does not play.
   ============================================================ */
import { byteRange } from "@/lib/byte-range";

export interface ClipPart {
  status: 200 | 206 | 416;
  body: Uint8Array | null;
  headers: Record<string, string>;
}

export function isClipType(contentType: string): boolean {
  return contentType.startsWith("video/");
}

/** The part of a clip that a request's `Range` header asks for, with the headers that go with it. */
export function clipPart(bytes: Uint8Array, rangeHeader: string | null): ClipPart {
  const size = bytes.byteLength;
  const range = byteRange(rangeHeader, size);
  if (range === "unsatisfiable") return { status: 416, body: null, headers: { "Content-Range": `bytes */${size}`, "Cache-Control": "no-store" } };
  const headers = { "Accept-Ranges": "bytes", "Vercel-CDN-Cache-Control": "no-store" };
  if (!range) return { status: 200, body: bytes, headers };
  return { status: 206, body: bytes.subarray(range.start, range.end + 1), headers: { ...headers, "Content-Range": `bytes ${range.start}-${range.end}/${size}` } };
}
