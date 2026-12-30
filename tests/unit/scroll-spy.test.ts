import { describe, expect, it } from "vitest";
import { aboveLineRootMargin, activeItem, coveredPoints, lineRootMargin } from "@/lib/scroll-spy";

describe("scroll spy", () => {
  it("builds a 1px line root at a viewport height", () => {
    expect(lineRootMargin(40, 900)).toBe("-40px 0px -859px 0px");
    expect(lineRootMargin(39.6, 900)).toBe("-40px 0px -859px 0px");
    expect(lineRootMargin(-5, 900)).toBe("-0px 0px -899px 0px");
  });

  it("builds a root that ends at the line and reaches far above the page", () => {
    expect(aboveLineRootMargin(360, 900)).toBe("1000000px 0px -540px 0px");
  });

  it("counts the bar's sample points that lie on a dark span", () => {
    const samples = [0.1, 0.3, 0.5, 0.7, 0.9];
    // bar 100..1100: samples at 200, 400, 600, 800, 1000
    expect(coveredPoints([], 100, 1000, samples)).toBe(0);
    expect(coveredPoints([{ left: 0, right: 1440 }], 100, 1000, samples)).toBe(5);
    expect(coveredPoints([{ left: 350, right: 650 }], 100, 1000, samples)).toBe(2);
    // two cards with a gutter under the centre
    expect(coveredPoints([{ left: 0, right: 590 }, { left: 610, right: 1440 }], 100, 1000, samples)).toBe(4);
  });

  it("picks the last section past the line, and the last item at the bottom", () => {
    const s = (passed: boolean[]) => ["work", "approach", "experience", "contact"].map((item, i) => ({ item, passed: passed[i] }));
    expect(activeItem(s([false, false, false, false]), false)).toBeNull();
    expect(activeItem(s([true, true, false, false]), false)).toBe("approach");
    expect(activeItem(s([true, true, true, false]), true)).toBe("contact");
    // at the bottom with nothing past the line (a very short page): nothing lights up
    expect(activeItem(s([false, false, false, false]), true)).toBeNull();
  });
});
