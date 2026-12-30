/* What the compressor (clip-worker.ts) and the page say to each other. */

export interface ClipJob {
  file: File;
  /** The clip must fit in this many bytes to be sent. */
  maxBytes: number;
  /** The file already is a clip: only take its first frame. */
  stillOnly?: boolean;
}

/** Why a video could not be made into a clip. */
export type ClipProblem = "unreadable" | "tooLong";

export type ClipReply =
  | { type: "progress"; share: number }
  | { type: "done"; clip: Uint8Array<ArrayBuffer>; still: Uint8Array<ArrayBuffer>; stillType: "image/png" | "image/jpeg" }
  | { type: "failed"; problem: ClipProblem };
