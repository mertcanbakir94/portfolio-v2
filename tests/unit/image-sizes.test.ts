import sharp from "sharp";
import { describe, expect, it } from "vitest";
import imageLoader from "@/lib/image-loader";
import { resizeImage } from "@/lib/site-content/resize-image";
import { DEVICE_SIZES, IMAGE_QUALITY, IMAGE_SIZES, isPhotoTakenOut, isResizableType, maxSideOf, requestedWidth, sizedImageUrl } from "@/lib/image-sizes";

const search = (query: string) => new URLSearchParams(query);

describe("sizedImageUrl", () => {
  it("asks the image routes for a width", () => {
    expect(sizedImageUrl("/work/swipix/cover-v5.png", 640)).toBe(`/work/swipix/cover-v5.png?w=640&q=${IMAGE_QUALITY}`);
    expect(sizedImageUrl("/panel/media/file/tovivu/flow-0011aabb.png", 1080)).toBe(`/panel/media/file/tovivu/flow-0011aabb.png?w=1080&q=${IMAGE_QUALITY}`);
    expect(sizedImageUrl("/photos/harbour.jpg", 750)).toBe(`/photos/harbour.jpg?w=750&q=${IMAGE_QUALITY}`);
  });

  it("leaves other sources as they are", () => {
    expect(sizedImageUrl("https://example.com/a.png", 640)).toBe("https://example.com/a.png");
    expect(sizedImageUrl("/og.png", 640)).toBe("/og.png");
    expect(sizedImageUrl("/work/swipix/a.png?v=2", 640)).toBe("/work/swipix/a.png?v=2");
    expect(sizedImageUrl("/work/swipix/a.png#locked", 640)).toBe("/work/swipix/a.png#locked");
  });

  it("is what the next/image loader returns", () => {
    expect(imageLoader({ src: "/work/swipix/a.png", width: 384, quality: 90 })).toBe(`/work/swipix/a.png?w=384&q=${IMAGE_QUALITY}`);
  });
});

describe("requestedWidth", () => {
  it("is null without a size: the file is sent as it is", () => {
    expect(requestedWidth(search(""))).toBeNull();
  });

  it("accepts every width next/image can ask for", () => {
    for (const width of [...IMAGE_SIZES, ...DEVICE_SIZES]) {
      expect(requestedWidth(search(`w=${width}&q=${IMAGE_QUALITY}`))).toBe(width);
      expect(requestedWidth(search(`w=${width}`))).toBe(width);
    }
  });

  it("refuses any other size or quality", () => {
    for (const query of ["w=641", "w=0", "w=-640", "w=640.5", "w=99999", "w=abc", "w=", "q=75", "w=640&q=100", "w=640&q="]) {
      expect(requestedWidth(search(query))).toBe("invalid");
    }
  });
});

describe("the size a photograph is sent at", () => {
  const sizeOf = async (width: number, height: number, key: string, asked: number | null) => {
    const bytes = new Uint8Array(await sharp({ create: { width, height, channels: 3, background: "#336699" } }).jpeg().toBuffer());
    const sent = await resizeImage({ bytes, contentType: "image/jpeg" }, asked, maxSideOf(key));
    const meta = await sharp(sent.bytes).metadata();
    return [meta.width, meta.height, sent.contentType];
  };

  it("is 2560 on the longer side at most, and never the stored file itself", async () => {
    for (const asked of [null, 3840]) {
      expect(await sizeOf(3000, 2000, "site/photos/a.jpg", asked)).toEqual([2560, 1707, "image/webp"]);
      expect(await sizeOf(1706, 2560, "site/photos/a.jpg", asked)).toEqual([1706, 2560, "image/webp"]);
    }
    expect(await sizeOf(1706, 2560, "site/photos/a.jpg", 640)).toEqual([640, 960, "image/webp"]);
    expect(await sizeOf(900, 600, "site/photos/a.jpg", 3840)).toEqual([900, 600, "image/webp"]);
  });

  it("does not limit the other images", async () => {
    expect(await sizeOf(2560, 1706, "swipix/a.jpg", null)).toEqual([2560, 1706, "image/jpeg"]);
    expect(await sizeOf(2560, 1706, "swipix/a.jpg", 2048)).toEqual([2048, 1365, "image/webp"]);
  });
});

describe("isPhotoTakenOut", () => {
  it("is true for a photo asked for as anything but an image on a page", () => {
    for (const dest of ["document", "empty", "iframe"]) expect(isPhotoTakenOut("site/photos/a.jpg", dest)).toBe(true);
    expect(isPhotoTakenOut("site/photos/a.jpg", "image")).toBe(false);
    expect(isPhotoTakenOut("site/photos/a.jpg", null)).toBe(false); // an older browser doesn't say
    expect(isPhotoTakenOut("swipix/a.png", "document")).toBe(false);
  });
});

describe("isResizableType", () => {
  it("resizes raster images only", () => {
    expect(isResizableType("image/png")).toBe(true);
    expect(isResizableType("image/jpeg")).toBe(true);
    expect(isResizableType("image/svg+xml")).toBe(false);
    expect(isResizableType("image/gif")).toBe(false);
  });
});
