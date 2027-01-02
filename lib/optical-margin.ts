/* ============================================================
   Optical left margin for very large text. Every letter carries a
   little empty space on its left inside the font. At text size it
   is invisible; in the hero it pushed the name about 12px off the
   column guide. The text stays text: the line only moves left by
   the space of its first letter.
   ============================================================ */
import type { CSSProperties } from "react";

/** Left side bearing of the capitals in Geist Sans at weight 600, in em. Measure again if the font or weight changes. */
const LEFT_SPACE: Readonly<Record<string, number>> = {
  A: 0.019, B: 0.08, C: 0.043, Ç: 0.043, D: 0.08, E: 0.08, F: 0.08, G: 0.043, Ğ: 0.043, H: 0.08,
  I: 0.08, İ: 0.079, J: 0.055, K: 0.08, L: 0.08, M: 0.08, N: 0.08, O: 0.043, Ö: 0.043, P: 0.08,
  Q: 0.043, R: 0.08, S: 0.053, Ş: 0.053, T: 0.011, U: 0.065, Ü: 0.065, V: 0.019, W: 0.037,
  X: 0.013, Y: -0.007, Z: 0.027,
};

/** Style for the element that sets the font size, so its first letter starts exactly on the container's edge. */
export function opticalMargin(text: string): CSSProperties {
  const space = LEFT_SPACE[text.charAt(0)];
  return space ? { marginLeft: `${-space}em` } : {};
}
