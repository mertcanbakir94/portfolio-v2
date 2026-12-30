import { describe, expect, test } from "vitest";
import { cueAt } from "@/components/case-study/motion-clip";
import { stepProgress } from "@/components/case-study/steps-over-clip";
import type { Block, Media } from "@/lib/case-study/types";
import { steppedClip } from "@/lib/case-study/visibility";

describe("cueAt", () => {
  const cues = [0, 1.85, 4.75].map((at) => ({ at, title: "", caption: "" }));
  test("gives the last cue that has started", () => {
    expect([0, 1.84, 1.85, 4.8, 99].map((time) => cueAt(cues, time))).toEqual([0, 0, 1, 2, 2]);
  });
  test("falls back to the first cue", () => {
    expect(cueAt([{ at: 1, title: "", caption: "" }], 0)).toBe(0);
  });
});

describe("steppedClip", () => {
  const L = { en: "a", tr: "a" };
  const clip: Media = { src: "/a.png", video: "/a.mp4", alt: L, ratio: "1 / 2", frame: "mockup", cues: [{ at: 0, title: L, caption: L }] };
  const media = (...items: Media[]): Block => ({ kind: "media", items });
  test("is the one clip with cues of a section", () => {
    expect(steppedClip([media(clip)])).toBe(clip);
  });
  test("takes a wide clip as well, but no other frame", () => {
    const wide: Media = { ...clip, frame: undefined, phone: { src: "/p.png", video: "/p.mp4", ratio: "2 / 3" } };
    expect(steppedClip([media(wide)])).toBe(wide);
    expect(steppedClip([media({ ...clip, frame: "browser" })])).toBeUndefined();
  });
  test("is nothing beside other content, or for a clip without cues", () => {
    expect(steppedClip([])).toBeUndefined();
    expect(steppedClip([media(clip, clip)])).toBeUndefined();
    expect(steppedClip([media(clip), media(clip)])).toBeUndefined();
    expect(steppedClip([media({ ...clip, cues: undefined })])).toBeUndefined();
    expect(steppedClip([media({ ...clip, video: undefined })])).toBeUndefined();
  });
});

describe("stepProgress", () => {
  const cues = [0, 4, 10].map((at) => ({ at, title: "", caption: "" }));
  test("fills a step's line from its own start to the next one's", () => {
    expect([0, 1, 4, 9].map((time) => stepProgress(cues, 0, time))).toEqual([0, 0.25, 1, 1]);
    expect([1, 4, 7, 12].map((time) => stepProgress(cues, 1, time))).toEqual([0, 0, 0.5, 1]);
  });
  test("leaves the last step without an end", () => {
    expect(stepProgress(cues, 2, 12)).toBe(0);
  });
});
