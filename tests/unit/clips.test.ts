import { mkdtemp, readFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, test } from "vitest";
import { encodeArgs, keepsOriginal, sourceInfo } from "@/components/panel/media/clip/recipe";
import { isVideoFile } from "@/components/panel/media/clip/compress-clip";
import { steppedClip } from "@/lib/case-study/visibility";
import type { Block } from "@/lib/case-study/types";
import {
  addStep,
  clipFiles,
  cuesOf,
  fitSteps,
  isClipRecord,
  parseSeconds,
  phoneFiles,
  removeStep,
  sameLength,
  soleClip,
  spreadSteps,
  stepSeconds,
  stepsFit,
  withClip,
  withLayout,
  withPhone,
  withStepSeconds,
  withStepStart,
  withoutClip,
  type StepCue,
} from "@/lib/cms/clip-editor";
import { ensureSeeded } from "@/lib/cms/content";
import { starterBlocks } from "@/lib/cms/section-starters";
import { buildSeed } from "@/lib/cms/seed";
import { detectMedia, replaceMedia, uploadMedia } from "@/lib/cms/services/media";
import { mp4Info } from "@/lib/cms/services/mp4";
import { preparePhoto } from "@/lib/cms/services/photo-file";
import { FileStore } from "@/lib/cms/store/file-store";
import { CLIP_MAX_BYTES } from "@/lib/clip-limits";
import { clipPart } from "@/lib/site-content/clip-response";

const CLIP = path.join(process.cwd(), "assets/work/swipix/swipe-steps-5.mp4");
const read = async (file: string): Promise<Uint8Array> => new Uint8Array(await readFile(file));
const PNG = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13, 0x49, 0x48, 0x44, 0x52, 0, 0, 0, 9, 0, 0, 0, 9, 8, 6, 0, 0, 0, 0, 0, 0, 0]);
const ascii = (text: string): number[] => [...Buffer.from(text, "latin1")];

const cue = (at: number, name = ""): StepCue => ({ at, title: { en: name, tr: name }, caption: { en: "", tr: "" } });
const times = (cues: readonly StepCue[]): number[] => cues.map((item) => item.at);

describe("reading an MP4", () => {
  test("finds the picture size of an H.264 file", async () => {
    expect(mp4Info(await read(CLIP))).toEqual({ width: 600, height: 1238 });
    expect(detectMedia(await read(CLIP))).toMatchObject({ mime: "video/mp4", width: 600, height: 1238 });
  });

  test("refuses another codec, a cut-off file and bytes that only claim to be a video", async () => {
    const bytes = await read(CLIP);
    const other = Buffer.from(bytes);
    for (let at = other.indexOf("avc1", 40); at >= 0; at = other.indexOf("avc1", at + 1)) other.write("hvc1", at, "latin1");
    expect(mp4Info(new Uint8Array(other))).toBeNull();
    expect(mp4Info(bytes.subarray(0, 2000))).toBeNull();
    expect(mp4Info(Uint8Array.from([0, 0, 0, 16, ...ascii("ftypisom"), 0, 0, 0, 0]))).toBeNull();
    // a box that claims to be longer than the file, or shorter than its own header
    expect(mp4Info(Uint8Array.from([0xff, 0xff, 0xff, 0xff, ...ascii("ftyp")]))).toBeNull();
    expect(mp4Info(Uint8Array.from([0, 0, 0, 2, ...ascii("ftyp")]))).toBeNull();
    expect(mp4Info(PNG)).toBeNull();
  });

  test("a photograph can't be a video", async () => {
    await expect(preparePhoto(await read(CLIP))).rejects.toMatchObject({ code: "unsupported" });
  });
});

describe("a clip in the library", () => {
  let dir: string;
  let store: FileStore;
  beforeEach(async () => {
    dir = await mkdtemp(path.join(os.tmpdir(), "clips-"));
    store = new FileStore(dir, (key) => `/files/${key}`);
    await ensureSeeded(store, () => buildSeed(path.join(process.cwd(), "assets")));
  });
  afterEach(() => rm(dir, { recursive: true, force: true }));

  test("is stored as an .mp4 with its size, up to the limit", async () => {
    const bytes = await read(CLIP);
    const doc = await uploadMedia(store, { name: "akış.mp4", bytes, project: "tovivu" });
    expect(doc.data).toMatchObject({ mime: "video/mp4", width: 600, height: 1238 });
    expect(doc.data.url).toMatch(/\.mp4$/);
    const padded = new Uint8Array(CLIP_MAX_BYTES + 1);
    padded.set(bytes);
    // the padding is one more box, so it still is a valid file
    new DataView(padded.buffer).setUint32(bytes.length, 0);
    padded.set(ascii("free"), bytes.length + 4);
    await expect(uploadMedia(store, { name: "big.mp4", bytes: padded, project: "tovivu" })).rejects.toMatchObject({ code: "tooLarge" });
  });

  test("is replaced by a clip only, and a picture by a picture", async () => {
    const clip = await uploadMedia(store, { name: "a.mp4", bytes: await read(CLIP), project: "tovivu" });
    const image = await uploadMedia(store, { name: "a.png", bytes: PNG, project: "tovivu" });
    await expect(replaceMedia(store, clip.id, { name: "b.png", bytes: PNG })).rejects.toMatchObject({ code: "unsupported" });
    await expect(replaceMedia(store, image.id, { name: "b.mp4", bytes: await read(CLIP) })).rejects.toMatchObject({ code: "unsupported" });
  });
});

describe("sending a clip", () => {
  const bytes = new Uint8Array(100);

  test("answers a range with that part and keeps the CDN out", () => {
    const part = clipPart(bytes, "bytes=0-1");
    expect(part.status).toBe(206);
    expect(part.body).toHaveLength(2);
    expect(part.headers).toMatchObject({ "Content-Range": "bytes 0-1/100", "Accept-Ranges": "bytes", "Vercel-CDN-Cache-Control": "no-store" });
    expect(clipPart(bytes, null)).toMatchObject({ status: 200, body: bytes });
    expect(clipPart(bytes, "bytes=100-")).toMatchObject({ status: 416, body: null });
  });
});

describe("compressing", () => {
  const FIGMA = "  Stream #0:0[0x1](und): Video: h264 (High) (avc1 / 0x31637661), yuv420p(progressive), 1920x1920, 46544 kb/s, 60 fps";
  const SITE = "  Stream #0:0[0x1](und): Video: h264 (High) (avc1 / 0x31637661), yuv420p(tv, bt709, progressive), 600x1238, 748 kb/s, 60 fps";

  test("reads what ffmpeg says about a file", () => {
    expect(sourceInfo(FIGMA)).toEqual({ codec: "h264", width: 1920, isBt709: false, isTagged: false, isYuv420: true });
    expect(sourceInfo(SITE)).toMatchObject({ isBt709: true, isTagged: true });
    expect(sourceInfo("input: Invalid data found when processing input")).toBeNull();
    expect(sourceInfo("  Stream #0:0: Audio: aac (LC), 44100 Hz")).toBeNull();
  });

  test("converts colours that carry no label, as Figma's exports do", () => {
    const filter = (log: string): string => encodeArgs("in", "out.mp4", sourceInfo(log)!, 23).join(" ");
    expect(filter(FIGMA)).toContain("in_color_matrix=bt601");
    expect(filter(SITE)).not.toContain("in_color_matrix");
  });

  test("keeps an original that plays everywhere when compressing it again gains little", () => {
    const site = sourceInfo(SITE)!;
    expect(keepsOriginal(site, true, 1000, 950, 5000)).toBe(true);
    expect(keepsOriginal(site, true, 1000, 500, 5000)).toBe(false);
    expect(keepsOriginal(site, false, 1000, 950, 5000)).toBe(false);
    expect(keepsOriginal(site, true, 6000, 5900, 5000)).toBe(false);
    expect(keepsOriginal(sourceInfo(FIGMA)!, true, 1000, 950, 5000)).toBe(false);
  });

  test("knows a video by its type or its name", () => {
    expect(isVideoFile(new File([], "a.mov"))).toBe(true);
    expect(isVideoFile(new File([], "a", { type: "video/webm" }))).toBe(true);
    expect(isVideoFile(new File([], "a.png", { type: "image/png" }))).toBe(false);
  });
});

describe("the steps of a clip", () => {
  const cues = [cue(0, "a"), cue(2, "b"), cue(5, "c")];

  test("last until the next one, the last until the clip ends", () => {
    expect(stepSeconds(cues, 10)).toEqual([2, 3, 5]);
    expect(stepSeconds(cues, undefined)).toEqual([2, 3, null]);
  });

  test("a longer step moves the ones after it, which keep their own length", () => {
    expect(times(withStepSeconds(cues, 0, 3.5))).toEqual([0, 3.5, 6.5]);
    expect(times(withStepSeconds(cues, 1, 0))).toEqual([0, 2, 2.5]);
    expect(times(withStepSeconds(cues, 2, 9))).toEqual([0, 2, 5]);
  });

  test("starts a step at the previewed moment, between its neighbours", () => {
    expect(times(withStepStart(cues, 1, 3.256, 10))).toEqual([0, 3.26, 5]);
    expect(times(withStepStart(cues, 1, 9, 10))).toEqual([0, 4.5, 5]);
    expect(times(withStepStart(cues, 2, 10, 10))).toEqual([0, 2, 9.5]);
    expect(times(withStepStart(cues, 0, 3, 10))).toEqual([0, 2, 5]);
  });

  test("adds a step in the second half of the last one, and removes down to two", () => {
    expect(times(addStep(cues, 10))).toEqual([0, 2, 5, 7.5]);
    expect(times(addStep([], 10))).toEqual([0, 5]);
    const without = removeStep(cues, 0);
    expect(without.map((item) => [item.at, item.title.en])).toEqual([[0, "b"], [5, "c"]]);
    expect(removeStep(without, 0)).toHaveLength(2);
  });

  test("squeezes steps that run past a shorter clip, and leaves the ones that fit", () => {
    expect(times(fitSteps(cues, 10, 20))).toEqual([0, 2, 5]);
    expect(times(fitSteps(cues, 4, 10))).toEqual([0, 0.8, 2]);
    expect(times(fitSteps(cues, 3))).toEqual([0, 1, 2]);
    expect(stepsFit(cues, 5.2)).toBe(false);
    expect(times(spreadSteps(cues, 9))).toEqual([0, 3, 6]);
  });

  test("compares lengths and reads typed seconds", () => {
    expect(sameLength(10, 10.2)).toBe(true);
    expect(sameLength(10, 12)).toBe(false);
    expect(sameLength(10, undefined)).toBe(true);
    expect([parseSeconds("3,5"), parseSeconds(" 2.25 "), parseSeconds(""), parseSeconds("0"), parseSeconds("abc")]).toEqual([3.5, 2.25, null, null, null]);
  });
});

describe("the videos of a clip", () => {
  const files = { video: "/w/a.mp4", src: "/w/a.png", ratio: "1600 / 900" };
  const phone = { video: "/w/p.mp4", src: "/w/p.png", ratio: "346 / 516" };

  test("a template's blank clip becomes a stepped clip once it has a video, in either layout", () => {
    for (const [id, frame] of [["clip-beside", "mockup"], ["clip-above", "none"]] as const) {
      const [block] = starterBlocks(id) as unknown as [{ items: Record<string, unknown>[] }];
      expect(isClipRecord(block.items[0])).toBe(true);
      expect(steppedClip([block as unknown as Block])).toBeUndefined();
      const filled = withPhone(withClip(block.items[0], files), phone);
      expect(steppedClip([{ ...block, items: [filled] } as unknown as Block])).toMatchObject({ frame, ...files, phone });
      expect(withLayout(filled, "beside").frame).toBe("mockup");
      expect(withLayout(filled, "above").frame).toBe("none");
    }
  });

  test("taking a video off keeps the steps and the phone's version", () => {
    const record = withPhone(withClip({ ratio: "1", cues: [cue(0), cue(3)] }, files), phone);
    const bare = withoutClip(record);
    expect(clipFiles(bare)).toBeUndefined();
    expect(cuesOf(bare)).toHaveLength(2);
    expect(phoneFiles(bare)).toEqual(phone);
    expect(phoneFiles(withPhone(record, undefined))).toBeUndefined();
    // a plain clip without steps still opens in the clip editor
    expect(isClipRecord(withoutClip({ video: "/w/a.mp4", src: "/w/a.png" }))).toBe(true);
  });

  test("only a block with one clip opens the clip editor in place of its list", () => {
    expect(soleClip([{ ...files }])).toBeDefined();
    expect(soleClip([{ ...files }, { ...files }])).toBeUndefined();
    expect(soleClip([{ src: "/w/a.png" }])).toBeUndefined();
    expect(soleClip([])).toBeUndefined();
  });
});
