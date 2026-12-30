import { expect, test } from "vitest";
import { needsBoxScroll } from "@/lib/box-scroll";

const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko)";

test("scrolls in a box on every iPhone browser, and nowhere else", () => {
  expect(needsBoxScroll(`${IPHONE} Version/27.3 Mobile/15E148 Safari/604.1`)).toBe(true);
  expect(needsBoxScroll(`${IPHONE} CriOS/143.0 Mobile/15E148 Safari/604.1`)).toBe(true);
  expect(needsBoxScroll("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/27.3 Safari/605.1.15")).toBe(false);
  expect(needsBoxScroll("Mozilla/5.0 (Linux; Android 16; Pixel 10) AppleWebKit/537.36 Chrome/143.0 Mobile Safari/537.36")).toBe(false);
  expect(needsBoxScroll(null)).toBe(false);
});
