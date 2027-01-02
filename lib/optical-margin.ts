/* ============================================================
   Optical left margin for very large text. Every letter carries a
   little empty space on its left inside the font. At text size it
   is invisible; in a big heading it pushes the line up to 12px off
   the column guide. The text stays text: it only moves left by the
   space of its first letter. For headings that can wrap use
   <OpticalText>, which does the same for every line.
   ============================================================ */
import type { CSSProperties } from "react";

/** Left side bearing in Geist Sans at weight 600, in em. Measure again if the font or weight changes. */
const LEFT_SPACE: Readonly<Record<string, number>> = {
  A: 0.019, B: 0.08, C: 0.043, Ç: 0.043, D: 0.08, E: 0.08, F: 0.08, G: 0.043, Ğ: 0.043, H: 0.08,
  I: 0.08, İ: 0.079, J: 0.055, K: 0.08, L: 0.08, M: 0.08, N: 0.08, O: 0.043, Ö: 0.043, P: 0.08,
  Q: 0.043, R: 0.08, S: 0.053, Ş: 0.053, T: 0.011, U: 0.065, Ü: 0.065, V: 0.019, W: 0.037,
  X: 0.013, Y: -0.007, Z: 0.027,
  a: 0.039, b: 0.07, c: 0.039, ç: 0.039, d: 0.039, e: 0.039, f: 0.051, g: 0.039, ğ: 0.039, h: 0.07,
  ı: 0.07, i: 0.068, j: -0.003, k: 0.07, l: 0.07, m: 0.07, n: 0.07, o: 0.039, ö: 0.039, p: 0.07,
  q: 0.039, r: 0.07, s: 0.039, ş: 0.039, t: 0.045, u: 0.07, ü: 0.07, v: 0.021, w: 0.021, x: 0.046,
  y: 0.021, z: 0.05,
  "0": 0.046, "1": 0.038, "2": 0.059, "3": 0.046, "4": 0.026, "5": 0.057, "6": 0.046, "7": 0.02,
  "8": 0.036, "9": 0.036, "+": 0.04, "~": 0.04, "%": 0.039,
};

/** The same for the equal-width digits of the `tabular` class, which are drawn differently. */
const LEFT_SPACE_TABULAR: Readonly<Record<string, number>> = {
  "0": 0.036, "1": 0.091, "2": 0.05, "3": 0.04, "4": 0.027, "5": 0.042, "6": 0.046, "7": 0.053,
  "8": 0.026, "9": 0.044,
};

/** Empty space in front of the text's first letter, in em; 0 when that letter is not measured. */
export function leftSpace(text: string): number {
  return LEFT_SPACE[text.charAt(0)] ?? 0;
}

const pullLeft = (space: number): CSSProperties => (space ? { marginLeft: `${-space}em` } : {});

/** Style for the element that sets the font size, so its first letter starts exactly on the container's edge. */
export function opticalMargin(text: string): CSSProperties {
  return pullLeft(leftSpace(text));
}

/** `opticalMargin` for a number set with the `tabular` class. */
export function opticalFigureMargin(value: string): CSSProperties {
  return pullLeft(LEFT_SPACE_TABULAR[value.charAt(0)] ?? leftSpace(value));
}
