/* ============================================================
   How a video becomes a clip for the site: the ffmpeg options and
   the choice between the new file and the original. Pure, so the
   rules are tested without running ffmpeg.
   ============================================================ */

/** Quality tried first, then the stronger one for a video that is still too big. Higher is smaller. */
export const CRF_STEPS = [23, 28] as const;
/** Wider clips are scaled down: this is sharp in the case study's widest column, also on a dense screen. */
const LANDSCAPE_MAX_WIDTH = 1600;
/** A phone clip is drawn at most 280 px wide on desktop and 420 px on a phone. */
const PORTRAIT_MAX_WIDTH = 840;
const MAX_FPS = 60;
/** Every step starts with a jump to its second: a full picture at least this often keeps that quick. */
const KEYFRAME_EVERY = 60;
/** Encoding again always costs a little quality, so the original stays unless the new file is clearly smaller. */
const WORTH_IT = 0.9;

export interface SourceInfo {
  /** Codec name as ffmpeg prints it ("h264", "hevc", "vp9"…). */
  codec: string;
  width: number;
  /** The file says its colours are BT.709. Figma's exports say nothing and are BT.601. */
  isBt709: boolean;
  /** Says how its colours are stored, whichever way. */
  isTagged: boolean;
  isYuv420: boolean;
}

/** Read the video stream from what ffmpeg prints about a file; null when it holds no video. */
export function sourceInfo(log: string): SourceInfo | null {
  const line = log.split("\n").find((entry) => /Stream #\S+.*: Video: /.test(entry));
  if (!line) return null;
  const codec = /Video: (\w+)/.exec(line)?.[1] ?? "";
  const size = /, (\d{2,5})x(\d{2,5})/.exec(line);
  if (!size) return null;
  return { codec, width: Number(size[1]), isBt709: line.includes("bt709"), isTagged: /bt\d{3}|smpte|gbr/.test(line), isYuv420: line.includes("yuv420p(") || line.includes("yuv420p,") };
}

export function encodeArgs(input: string, output: string, source: SourceInfo, crf: number): string[] {
  const width = `trunc(min(iw\\,if(gte(iw\\,ih)\\,${LANDSCAPE_MAX_WIDTH}\\,${PORTRAIT_MAX_WIDTH}))/2)*2`;
  const colors = `${source.isTagged ? "" : "in_color_matrix=bt601:"}out_color_matrix=bt709:out_range=tv`;
  return [
    ...["-i", input, "-map", "0:v:0", "-an", "-sn", "-dn", "-map_metadata", "-1"],
    ...["-vf", `scale=w=${width}:h=-2:flags=lanczos:${colors},setsar=1,format=yuv420p,setparams=range=tv:colorspace=bt709:color_primaries=bt709:color_trc=bt709`, "-fpsmax", String(MAX_FPS)],
    ...["-c:v", "libx264", "-preset", "veryfast", "-crf", String(crf), "-g", String(KEYFRAME_EVERY)],
    ...["-movflags", "+faststart", "-y", output],
  ];
}

/** The clip's first frame, shown until it plays. */
export function stillArgs(input: string, output: string): string[] {
  return ["-i", input, "-frames:v", "1", "-vf", "scale=in_color_matrix=bt709:out_range=pc,format=rgb24", "-q:v", "2", "-y", output];
}

/** Whether the original already is a clip every browser plays and compressing it again gained too little. */
export function keepsOriginal(source: SourceInfo, isMp4: boolean, originalBytes: number, newBytes: number, maxBytes: number): boolean {
  const isPlayable = isMp4 && source.codec === "h264" && source.isYuv420 && source.isBt709;
  return isPlayable && originalBytes <= maxBytes && newBytes > originalBytes * WORTH_IT;
}
