import { describe, expect, test } from "vitest";
import { opticalFigureMargin, opticalMargin } from "@/lib/optical-margin";

describe("opticalMargin", () => {
  test("pulls a line left by the space in front of its first letter", () => {
    expect(opticalMargin("Mert Can")).toEqual({ marginLeft: "-0.08em" });
    expect(opticalMargin("Senior")).toEqual({ marginLeft: "-0.053em" });
  });
  test("leaves a line alone when the first letter is not measured", () => {
    expect(opticalMargin("")).toEqual({});
    expect(opticalMargin("—")).toEqual({});
  });
  test("uses the equal-width digit shapes for figures", () => {
    expect(opticalFigureMargin("15+")).toEqual({ marginLeft: "-0.091em" });
    expect(opticalFigureMargin("~116")).toEqual({ marginLeft: "-0.04em" });
  });
});
