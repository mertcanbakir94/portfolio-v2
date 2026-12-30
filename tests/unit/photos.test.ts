import { existsSync } from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { GET } from "@/app/photos/[file]/route";
import { PHOTOS, copiesFor, shuffleForRows, splitRows, toView, visiblePhotos, type Photo } from "@/lib/photos";

const photo = (src: string, extra: Partial<Photo> = {}): Photo => ({
  src,
  width: 1500,
  height: 1000,
  place: { en: "Izmir", tr: "İzmir" },
  year: "2025",
  ...extra,
});

describe("the photo list", () => {
  it("names files that exist, at their real size", async () => {
    for (const { src, width, height } of PHOTOS) {
      const file = path.join(process.cwd(), "assets", src);
      expect(existsSync(file), src).toBe(true);
      const real = await sharp(file).metadata();
      expect([real.width, real.height], src).toEqual([width, height]);
    }
  });

  it("has a place for every photo in both languages, each file once", () => {
    for (const { place } of PHOTOS) for (const text of [place.en, place.tr]) expect(text.trim()).not.toBe("");
    expect(new Set(PHOTOS.map(({ src }) => src)).size).toBe(PHOTOS.length);
  });
});

describe("visiblePhotos", () => {
  const list = [photo("/photos/a.jpg"), photo("/photos/b.jpg", { placeholder: true })];

  it("never shows a placeholder on the live site", () => {
    expect(visiblePhotos(list, true).map(({ src }) => src)).toEqual(["/photos/a.jpg"]);
    expect(visiblePhotos(list, false)).toHaveLength(2);
  });
});

describe("toView", () => {
  it("joins place and year in the reader's language, and leaves out what is missing", () => {
    expect(toView(photo("/photos/a.jpg"), "tr")).toMatchObject({ alt: "İzmir, 2025", caption: "İzmir, 2025" });
    expect(toView(photo("/photos/a.jpg", { year: "" }), "en").caption).toBe("Izmir");
  });
});

describe("splitRows", () => {
  it("puts the first half in the upper row and drops an empty row", () => {
    expect(splitRows([1, 2, 3, 4, 5])).toEqual([[1, 2, 3], [4, 5]]);
    expect(splitRows([1])).toEqual([[1]]);
    expect(splitRows([])).toEqual([]);
  });
});

describe("shuffleForRows", () => {
  it("uses every photo once, and gives both rows the same mix of shapes", () => {
    for (let round = 0; round < 50; round++) {
      const order = shuffleForRows(PHOTOS);
      expect([...order].sort((a, b) => a - b)).toEqual([...PHOTOS.keys()]);
      const portraits = splitRows(order).map((row) => row.filter((index) => PHOTOS[index].width < PHOTOS[index].height).length);
      expect(portraits).toEqual([2, 2]);
    }
  });

  it("changes the order from one visit to the next", () => {
    expect(new Set(Array.from({ length: 20 }, () => shuffleForRows(PHOTOS).join())).size).toBeGreaterThan(10);
    expect(shuffleForRows([])).toEqual([]);
  });
});

describe("copiesFor", () => {
  it("keeps the row full at every point of a slide of one set", () => {
    for (const [row, set] of [[390, 947], [1440, 1508], [2560, 1597], [3840, 400]]) {
      expect((copiesFor(row, set) - 1) * set).toBeGreaterThanOrEqual(row);
    }
    expect(copiesFor(1440, 0)).toBe(2);
  });
});

describe("GET /photos/<file>", () => {
  const get = (file: string, query = "") => GET(new Request(`http://localhost/photos/${file}${query}`), { params: Promise.resolve({ file }) });

  it("scales a photo down to a width the site uses, as a cacheable WebP", async () => {
    const response = await get("placeholder-01.jpg", "?w=384&q=75");
    expect(response.status).toBe(200);
    expect(response.headers.get("Content-Type")).toBe("image/webp");
    expect(response.headers.get("Cache-Control")).toMatch(/^public, .*s-maxage=/);
    expect((await sharp(Buffer.from(await response.arrayBuffer())).metadata()).width).toBe(384);
  });

  it("refuses other sizes, other files and paths out of the folder", async () => {
    expect((await get("placeholder-01.jpg", "?w=385")).status).toBe(400);
    for (const file of ["missing.jpg", "../work/swipix/cover-v5.png", "..%2Fsecret.jpg", "notes.txt"]) expect((await get(file)).status, file).toBe(404);
  });
});
