import type { ClipJob, ClipProblem, ClipReply } from "./messages";

/** Largest video the browser is asked to open: Figma's own exports are about 60 MB. */
export const SOURCE_MAX_BYTES = 150 * 1024 * 1024;

export const VIDEO_ACCEPT = "video/mp4,video/quicktime,video/webm,.mp4,.mov,.webm";
const VIDEO_NAME = /\.(?:mp4|m4v|mov|webm)$/i;

/** Some systems give a .mov no type, so the name counts too. */
export function isVideoFile(file: File): boolean {
  return file.type.startsWith("video/") || VIDEO_NAME.test(file.name);
}

export type ClipFailure = ClipProblem | "notVideo" | "sourceTooLarge" | "cancelled";

export type ClipOutcome = { ok: true; clip: File; still: File } | { ok: false; failure: ClipFailure };

export interface CompressOptions {
  maxBytes: number;
  /** The file already is a clip: keep it and only take its first frame. */
  stillOnly?: boolean;
  /** 0 to 1. Starts again when a second, stronger pass is needed. */
  onProgress?: (share: number) => void;
  signal?: AbortSignal;
}

/** Turn any video file into a small clip for the site, and its first frame into the clip's still. Takes about as long as the video, or a few times that. */
export function compressClip(file: File, { maxBytes, stillOnly, onProgress, signal }: CompressOptions): Promise<ClipOutcome> {
  // ffmpeg would open a picture too, and make a clip of one frame
  if (!isVideoFile(file)) return Promise.resolve({ ok: false, failure: "notVideo" });
  if (file.size > SOURCE_MAX_BYTES) return Promise.resolve({ ok: false, failure: "sourceTooLarge" });
  if (signal?.aborted) return Promise.resolve({ ok: false, failure: "cancelled" });
  const stem = file.name.replace(/\.[^.]+$/, "") || "clip";

  return new Promise((resolve) => {
    const worker = new Worker(new URL("./clip-worker.ts", import.meta.url), { type: "module" });
    const onAbort = (): void => finish({ ok: false, failure: "cancelled" });
    const finish = (outcome: ClipOutcome): void => {
      worker.terminate();
      signal?.removeEventListener("abort", onAbort);
      resolve(outcome);
    };
    signal?.addEventListener("abort", onAbort);
    worker.addEventListener("error", () => finish({ ok: false, failure: "unreadable" }));
    worker.addEventListener("message", (event: MessageEvent<ClipReply>) => {
      const message = event.data;
      if (message.type === "progress") onProgress?.(message.share);
      else if (message.type === "failed") finish({ ok: false, failure: message.problem });
      else {
        finish({
          ok: true,
          clip: new File([message.clip], `${stem}.mp4`, { type: "video/mp4" }),
          still: new File([message.still], `${stem}.${message.stillType === "image/png" ? "png" : "jpg"}`, { type: message.stillType }),
        });
      }
    });
    const job: ClipJob = { file, maxBytes, stillOnly };
    worker.postMessage(job);
  });
}
