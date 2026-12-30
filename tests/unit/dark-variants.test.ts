import { existsSync, readdirSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { DARK_VARIANTS, darkVariantOf } from "@/lib/case-study/dark-variants";
import { contrastRatio, readableOnDark } from "@/lib/color";

const ASSETS = path.join(process.cwd(), "assets", "work");

describe("dark versions of case-study images", () => {
  it("ships a cut-out for every listed image", () => {
    for (const name of DARK_VARIANTS) expect(existsSync(path.join(ASSETS, `${name.replace("/work/", "")}-dark.webp`)), name).toBe(true);
  });

  it("lists every cut-out that ships, beside its original", () => {
    for (const slug of readdirSync(ASSETS)) {
      const files = readdirSync(path.join(ASSETS, slug));
      for (const file of files.filter((f) => f.endsWith("-dark.webp"))) {
        const name = file.replace("-dark.webp", "");
        expect(DARK_VARIANTS.has(`/work/${slug}/${name}`), file).toBe(true);
        expect(files.some((f) => [".jpg", ".png", ".svg"].some((ext) => f === `${name}${ext}`)), file).toBe(true);
      }
    }
  });

  it("finds the version of a listed image or clip and leaves the rest alone", () => {
    expect(darkVariantOf("/work/tovivu/habit-hand.jpg")).toBe("/work/tovivu/habit-hand-dark.webp");
    expect(darkVariantOf("/work/swipix/swipe-steps-5.mp4")).toBe("/work/swipix/swipe-steps-5-dark.webp");
    expect(darkVariantOf("/work/tovivu/roadmap.png")).toBeNull();
    expect(darkVariantOf("/panel/media/file/tovivu/habit-hand.jpg")).toBeNull();
  });
});

describe("readableOnDark", () => {
  it("lightens a colour until it reads on the dark theme's surfaces", () => {
    for (const hex of ["#275CFC", "#0D016B", "#000000"]) expect(contrastRatio(readableOnDark(hex), "#2a2a2a")).toBeGreaterThanOrEqual(4.5);
  });

  it("keeps a colour that already reads, and one it cannot measure", () => {
    expect(readableOnDark("#EAB308")).toBe("#EAB308");
    expect(readableOnDark("oklch(0.5 0.1 20)")).toBe("oklch(0.5 0.1 20)");
  });
});
