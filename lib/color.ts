/** Relative luminance below which a surface counts as dark (the header switches to its light style over it). */
const DARK_LUMINANCE = 0.4;
/** Least contrast white text must have on a colour to stay white; below it the text is set in ink. */
const WHITE_TEXT_MIN_CONTRAST = 3;
const WHITE = "#ffffff";

/** WCAG relative luminance of a #rrggbb colour, from 0 (black) to 1 (white). Any other format has none. */
function luminanceOf(hex: string): number | undefined {
  const m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex.trim());
  if (!m) return undefined;
  const [r, g, b] = m.slice(1).map((h) => {
    const c = parseInt(h, 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** True for dark #rrggbb colours (WCAG relative luminance). Unknown formats count as light. */
export function isDarkHex(hex: string): boolean {
  const luminance = luminanceOf(hex);
  return luminance !== undefined && luminance < DARK_LUMINANCE;
}

/** WCAG contrast ratio of two #rrggbb colours, from 1 (the same) to 21 (black on white). Undefined when either is in another format. */
export function contrastRatio(a: string, b: string): number | undefined {
  const first = luminanceOf(a);
  const second = luminanceOf(b);
  if (first === undefined || second === undefined) return undefined;
  return (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05);
}

/**
 * True when white text reads on the colour: at least 3:1 against it. Stricter than `isDarkHex`,
 * which only tells a dark surface from a light one: a mid-tone can count as dark and still leave
 * white text too faint. Unknown formats take ink, as a light colour does.
 */
export function readsWhiteOn(hex: string): boolean {
  const contrast = contrastRatio(WHITE, hex);
  return contrast !== undefined && contrast >= WHITE_TEXT_MIN_CONTRAST;
}

/** Attribute that marks a dark surface for the header's colour switch. */
export const DARK_SURFACE = { "data-surface": "dark" } as const;

/** The lightest dark surface of the site's dark theme (--color-inset): a colour that reads on it reads on the others. */
const DARK_THEME_SURFACE = "#2a2a2a";
const TEXT_MIN_CONTRAST = 4.5;
const LIGHTEN_STEP = 0.05;

/** `hex` mixed with white; `share` is the part of white, from 0 to 1. */
function mixWithWhite(hex: string, share: number): string {
  const channels = hex.trim().replace("#", "").match(/../g) ?? [];
  return `#${channels.map((c) => Math.round(parseInt(c, 16) + (255 - parseInt(c, 16)) * share).toString(16).padStart(2, "0")).join("")}`;
}

/** A project colour as the dark theme uses it for text and marks: itself, or lightened just until it reads (4.5:1). */
export function readableOnDark(hex: string): string {
  if (contrastRatio(hex, DARK_THEME_SURFACE) === undefined) return hex;
  for (let share = 0; share < 1; share += LIGHTEN_STEP) {
    const mixed = share === 0 ? hex : mixWithWhite(hex, share);
    if ((contrastRatio(mixed, DARK_THEME_SURFACE) ?? 0) >= TEXT_MIN_CONTRAST) return mixed;
  }
  return WHITE;
}
