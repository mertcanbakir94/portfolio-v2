/** The bytes a `Range` header asks for, both ends included. */
export interface ByteRange {
  start: number;
  end: number;
}

/**
 * Reads a single `bytes=` range for a file of `size` bytes. null: no range, or one we don't serve
 * (several at once, another unit), so the whole file is sent, which HTTP allows.
 */
export function byteRange(header: string | null, size: number): ByteRange | null | "unsatisfiable" {
  const match = /^bytes=(\d*)-(\d*)$/.exec(header?.trim() ?? "");
  if (!match || (!match[1] && !match[2])) return null;
  const last = size - 1;
  // "bytes=-500": the last 500 bytes
  if (!match[1]) return Number(match[2]) === 0 ? "unsatisfiable" : { start: Math.max(0, size - Number(match[2])), end: last };
  const start = Number(match[1]);
  const end = match[2] ? Math.min(Number(match[2]), last) : last;
  if (match[2] && Number(match[2]) < start) return null;
  return start > last ? "unsatisfiable" : { start, end };
}
