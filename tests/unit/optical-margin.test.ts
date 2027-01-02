import { describe, expect, test } from "vitest";
import { opticalMargin } from "@/lib/optical-margin";

describe("opticalMargin", () => {
  test("pulls a line left by the space in front of its first letter", () => {
    expect(opticalMargin("Mert Can")).toEqual({ marginLeft: "-0.08em" });
    expect(opticalMargin("Senior")).toEqual({ marginLeft: "-0.053em" });
  });
  test("leaves a line alone when the first letter is not measured", () => {
    expect(opticalMargin("")).toEqual({});
    expect(opticalMargin("7+")).toEqual({});
  });
});
