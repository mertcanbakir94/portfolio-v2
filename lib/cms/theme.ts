/* ============================================================
   Colours of a case study in the "bands" layout, as the panel
   stores and edits them. Client-safe: no schema import.
   ============================================================ */

/** A colour as the site uses it: #rrggbb. */
export const HEX_COLOR_PATTERN = /^#[0-9a-fA-F]{6}$/;

export interface ProjectThemeRecord {
  brand: string;
  brandInk: string;
  accent: string;
  accentInk: string;
  primary?: string;
  primaryInk?: string;
}

/** What the bands layout shows for a project without colours of its own (components/case-study/bands.tsx). */
export function fallbackTheme(cover: { field: string; ink: string }): ProjectThemeRecord {
  return { brand: cover.field, brandInk: cover.ink, accent: "#ffffff", accentInk: "#0a0a0a" };
}
