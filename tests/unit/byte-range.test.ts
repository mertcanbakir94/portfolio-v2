import { describe, expect, test } from "vitest";
import { byteRange } from "@/lib/byte-range";

describe("byteRange", () => {
  test("reads the ranges browsers send for a video", () => {
    expect(byteRange("bytes=0-1", 100)).toEqual({ start: 0, end: 1 });
    expect(byteRange("bytes=40-", 100)).toEqual({ start: 40, end: 99 });
    expect(byteRange("bytes=40-500", 100)).toEqual({ start: 40, end: 99 });
    expect(byteRange("bytes=-10", 100)).toEqual({ start: 90, end: 99 });
    expect(byteRange("bytes=-500", 100)).toEqual({ start: 0, end: 99 });
  });

  test("sends the whole file when there is no range it serves", () => {
    for (const header of [null, "", "bytes=-", "bytes=0-1,4-5", "items=0-1", "bytes=9-3"]) expect(byteRange(header, 100)).toBeNull();
  });

  test("refuses a range past the end of the file", () => {
    expect(byteRange("bytes=100-", 100)).toBe("unsatisfiable");
    expect(byteRange("bytes=-0", 100)).toBe("unsatisfiable");
  });
});
