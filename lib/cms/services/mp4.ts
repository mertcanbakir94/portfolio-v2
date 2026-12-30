/* ============================================================
   Reads what the media library needs from an MP4's own headers: is
   it a video every browser plays (H.264), and how big is its picture.
   An MP4 is a tree of boxes: 4 bytes size, 4 bytes name, content.
   Uploads are untrusted, so every size is checked against its parent.
   ============================================================ */

interface Box {
  name: string;
  /** Where the content starts and ends. */
  start: number;
  end: number;
}

const HEADER = 8;
/** `size` 1: the real size follows the name in 8 bytes. */
const LONG_HEADER = 16;
const H264_ENTRIES: readonly string[] = ["avc1", "avc3"];
/** Bytes before the entries of an `stsd` box: version, flags and the entry count. */
const STSD_PREFIX = 8;
/** Width and height are the last 8 bytes of `tkhd`, as 16.16 fixed-point numbers. */
const TKHD_SIZE_BYTES = 8;
const FIXED_POINT = 0x10000;

function boxes(data: DataView, start: number, end: number): Box[] {
  const found: Box[] = [];
  let at = start;
  while (at + HEADER <= end) {
    const short = data.getUint32(at);
    const isLong = short === 1 && at + LONG_HEADER <= end;
    // 0: the box runs to the end of the file
    const size = isLong ? Number(data.getBigUint64(at + HEADER)) : short === 0 ? end - at : short;
    const header = isLong ? LONG_HEADER : HEADER;
    if (size < header || at + size > end) break;
    const name = String.fromCharCode(data.getUint8(at + 4), data.getUint8(at + 5), data.getUint8(at + 6), data.getUint8(at + 7));
    found.push({ name, start: at + header, end: at + size });
    at += size;
  }
  return found;
}

/** The box at a path of names below `parent`, taking the first of each name. */
function inside(data: DataView, parent: Box, ...path: string[]): Box | undefined {
  return path.reduce<Box | undefined>((box, name) => box && boxes(data, box.start, box.end).find((child) => child.name === name), parent);
}

export interface Mp4Info {
  width: number;
  height: number;
}

/** The picture size of an H.264 MP4; null for anything else (another container, another codec, a cut-off file). */
export function mp4Info(bytes: Uint8Array): Mp4Info | null {
  const data = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const top = boxes(data, 0, bytes.byteLength);
  if (top[0]?.name !== "ftyp") return null;
  const movie = top.find((box) => box.name === "moov");
  if (!movie || !top.some((box) => box.name === "mdat")) return null;

  for (const track of boxes(data, movie.start, movie.end).filter((box) => box.name === "trak")) {
    const samples = inside(data, track, "mdia", "minf", "stbl", "stsd");
    const header = inside(data, track, "tkhd");
    if (!samples || !header || header.end - header.start < TKHD_SIZE_BYTES) continue;
    if (!boxes(data, samples.start + STSD_PREFIX, samples.end).some((entry) => H264_ENTRIES.includes(entry.name))) continue;
    const width = Math.round(data.getUint32(header.end - 8) / FIXED_POINT);
    const height = Math.round(data.getUint32(header.end - 4) / FIXED_POINT);
    if (width > 0 && height > 0) return { width, height };
  }
  return null;
}
