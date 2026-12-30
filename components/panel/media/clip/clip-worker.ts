/* ============================================================
   Compresses a video in the browser, off the page's own thread,
   with ffmpeg built for the browser: nothing big travels to the
   server, and the server spends no time on it.
   One job per worker: the page ends it when the reply arrives.
   ============================================================ */
import createCore from "@ffmpeg/core";
import type { ClipJob, ClipReply } from "./messages";
import { CRF_STEPS, encodeArgs, keepsOriginal, sourceInfo, stillArgs } from "./recipe";

const wasmUrl = new URL("@ffmpeg/core/wasm", import.meta.url).href;

const INPUT = "input";
const OUTPUT = "clip.mp4";
const MP4_BRAND_AT = 4;

function reply(message: ClipReply): void {
  self.postMessage(message);
}

function isMp4(bytes: Uint8Array): boolean {
  const start = MP4_BRAND_AT;
  return String.fromCharCode(...bytes.subarray(start, start + 4)) === "ftyp" && !String.fromCharCode(...bytes.subarray(start + 4, start + 8)).startsWith("qt");
}

async function compress({ file, maxBytes, stillOnly }: ClipJob): Promise<ClipReply> {
  const core = await createCore({ mainScriptUrlOrBlob: `#${btoa(JSON.stringify({ wasmURL: wasmUrl }))}` });
  const log: string[] = [];
  core.setLogger(({ message }) => log.push(message));
  core.setTimeout(-1);
  const run = (args: readonly string[]): boolean => {
    core.exec("-hide_banner", "-nostdin", ...args);
    const succeeded = core.ret === 0;
    core.reset();
    return succeeded;
  };

  const withStill = (clip: Uint8Array<ArrayBuffer>, path: string): ClipReply => {
    if (!run(stillArgs(path, "still.png"))) return { type: "failed", problem: "unreadable" };
    const still = core.FS.readFile("still.png");
    if (still.byteLength <= maxBytes) return { type: "done", clip, still, stillType: "image/png" };
    if (!run(stillArgs(path, "still.jpg"))) return { type: "failed", problem: "unreadable" };
    return { type: "done", clip, still: core.FS.readFile("still.jpg"), stillType: "image/jpeg" };
  };

  const original = new Uint8Array(await file.arrayBuffer());
  core.FS.writeFile(INPUT, original);
  run(["-i", INPUT]); // without an output ffmpeg only describes the file (and "fails")
  const source = sourceInfo(log.join("\n"));
  if (!source) return { type: "failed", problem: "unreadable" };

  if (stillOnly) return withStill(original, INPUT);

  core.setProgress(({ progress }) => reply({ type: "progress", share: Math.min(1, Math.max(0, progress)) }));
  let clip: Uint8Array<ArrayBuffer> | null = null;
  for (const crf of CRF_STEPS) {
    if (!run(encodeArgs(INPUT, OUTPUT, source, crf))) return { type: "failed", problem: "unreadable" };
    clip = core.FS.readFile(OUTPUT);
    if (clip.byteLength <= maxBytes) break;
  }
  core.setProgress(() => undefined);
  if (!clip) return { type: "failed", problem: "unreadable" };
  const isOriginalKept = keepsOriginal(source, isMp4(original), original.byteLength, clip.byteLength, maxBytes);
  if (isOriginalKept) clip = original;
  if (clip.byteLength > maxBytes) return { type: "failed", problem: "tooLong" };

  return withStill(clip, isOriginalKept ? INPUT : OUTPUT);
}

self.addEventListener("message", (event: MessageEvent<ClipJob>) => {
  compress(event.data).then(reply, () => reply({ type: "failed", problem: "unreadable" }));
});
