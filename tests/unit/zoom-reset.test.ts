import { describe, expect, test } from "vitest";
import { isZoomed, resetSteps } from "@/lib/zoom-reset";

describe("zoom reset", () => {
  test("treats a hair above 1 as the page's own size", () => {
    expect([1, 1.004, 1.2, 3].map(isZoomed)).toEqual([false, false, true, true]);
  });

  test("makes the present scale the minimum, without an initial scale, then puts the page's content back", () => {
    const own = "width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no";
    const [first, second] = resetSteps(1.75, own);
    expect(first).toBe("width=device-width, minimum-scale=1.75, maximum-scale=1.75");
    expect(second).toBe(own);
  });
});
