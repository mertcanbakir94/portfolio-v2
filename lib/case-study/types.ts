/* ============================================================
   Case-study content model.
   A case study is an ordered list of sections. Each section has a
   type (which gives it a default title and a chapter) and a list of
   blocks. Every section and every block is optional: use only what
   a project can honestly show. See docs/case-study-template.md.
   ============================================================ */
import type { L } from "@/lib/i18n/config";

/** The 25 section types the template supports, in their default reading order. */
export const SECTION_TYPES = [
  // Overview
  "role",
  "team",
  // Problem
  "background",
  "problem",
  "goals",
  // Discovery
  "research",
  "user-research",
  "competitors",
  "personas",
  "journey",
  // Approach
  "process",
  "ia",
  "flows",
  "wireframes",
  "exploration",
  "testing",
  "iterations",
  "decisions",
  // Solution
  "solution",
  "key-screens",
  "ui-design",
  "visual-design",
  "prototyping",
  // Impact
  "outcomes",
  // Reflection
  "learnings",
] as const;
export type SectionType = (typeof SECTION_TYPES)[number];

export const CHAPTERS = ["overview", "problem", "discovery", "approach", "solution", "impact", "reflection"] as const;
export type Chapter = (typeof CHAPTERS)[number];

/* ---------- media ---------- */

/**
 * `phone` sits on a white card; `device` is the bare phone, for coloured bands;
 * `mockup` is a finished device render (the phone is part of the image), shown whole
 * at phone width with no frame drawn around it; `stage` stands a browser window or a phone that
 * is part of the image on a ground, so its edges show on any band; a gallery of them shares one.
 */
export type MediaFrame = "none" | "browser" | "phone" | "device" | "mockup" | "stage";

export interface Annotation {
  /** position of the numbered marker, in % of the image */
  x: number;
  y: number;
  label: L;
}

/** One moment of a clip, named in the page's own text while the clip shows it. */
export interface MotionCue {
  /** seconds into the clip */
  at: number;
  title: L;
  caption: L;
}

export interface Media {
  /** file under /public, e.g. /work/<slug>/booking.webp */
  src?: string;
  alt: L;
  /** CSS aspect ratio, e.g. "16 / 10" */
  ratio: string;
  frame?: MediaFrame;
  /** Short name of what the image shows, set above the caption. */
  title?: L;
  caption?: L;
  /** background behind the image (and the placeholder) */
  field?: string;
  annotations?: Annotation[];
  /** Very wide image (a canvas, a component sheet): on narrow screens it keeps a readable width and scrolls sideways. Applies to `frame: "none"` only. */
  pan?: boolean;
  /**
   * How the image sits in its box: `cover` (default) fills it, `contain` shows it whole. With `natural`
   * the box takes the file's own proportions: picking a file in the panel sets `ratio` from its size.
   */
  fit?: "cover" | "contain" | "natural";
  /**
   * A larger file under /public, opened full-screen when the image is clicked (a tag with a
   * magnifier follows the cursor on hover). For `frame: "mockup"`; a PNG with a transparent
   * ground reads best on the viewer's dark backdrop.
   */
  full?: string;
  /**
   * A short, silent, looping clip (MP4 under /work/<slug>/) that plays over the image while it is on
   * screen. For `frame: "mockup"`, or for `frame: "none"` together with `cues`. `src` stays the still: export it as the clip's first frame, both
   * with the same proportions and on the band's background colour.
   */
  video?: string;
  /**
   * With `video` and `cues`: the version phones get instead, still and clip.
   * It has to run on the same clock, so the `cues` fit both. Only the version in use is downloaded.
   */
  phone?: { src: string; video: string; ratio: string };
  /**
   * With `video`: the moments the clip goes through, each from its `at` (seconds into the
   * clip; the first starts at 0). When the clip is its section's only content they are listed as steps: beside a `mockup`, above a wide
   * clip (`frame: "none"`).
   */
  cues?: MotionCue[];
  /**
   * Lets the image run past its box, in % of the box per side: a cut-out whose
   * hand or shadow overflows its card. `ratio` stays the ratio of the box.
   * Used by a section's `aside` in the bands layout.
   */
  bleed?: { top?: number; right?: number; bottom?: number; left?: number };
  /** Label for an empty slot while `src` is missing. Empty slots render in development only. */
  placeholder?: L;
  /** Where the real image should go, e.g. "public/work/holacon/flow-organiser.webp" (shown on the dev slot). */
  slot?: string;
}

/* ---------- blocks ---------- */

export interface Step {
  title: string;
  body: string;
}

export interface Card {
  title: string;
  body: string;
}

export interface Decision {
  /** what was chosen */
  decision: string;
  /** what it was chosen over (optional) */
  instead?: string;
  why: string;
}

export interface Persona {
  name: string;
  role: string;
  quote?: string;
  goals: string[];
  frustrations: string[];
  /** A small portrait beside the name; without it the card shows the initial. */
  portrait?: Media;
}

export type Sentiment = "positive" | "neutral" | "negative";

export interface JourneyStage {
  stage: string;
  doing: string;
  sentiment: Sentiment;
  opportunity?: string;
}

export interface Version {
  label: L;
  media: Media;
  note?: L;
}

/**
 * Surface of a column card: white by default, one of the project's theme
 * colours, the site's dark surface (`ink`), or a faint tint of the band's own
 * text colour (`soft`, for cards on a dark or coloured band).
 */
export type ColumnTone = "brand" | "accent" | "ink" | "soft";

/** One column of a side-by-side comparison, structure diagram or decision flow. */
export interface Column {
  kicker?: string;
  title?: string;
  /** one short line under the title */
  text?: string;
  /** short entries listed under the title (or shown as chips) */
  items?: string[];
  /** labelled paragraphs, e.g. "What I took" / "What I changed" */
  rows?: { label: string; text: string }[];
  tone?: ColumnTone;
}

export interface Swatch {
  /** token or role name */
  name: L;
  /** #rrggbb */
  value: string;
}

/** One bar of a timeline: `start` is the 1-based unit it begins in, `span` how many units it covers. */
export interface TimelineBar {
  label: L;
  start: number;
  span: number;
  highlight?: boolean;
}

/** A row of colour steps from light to dark, with its name. */
export interface ColourScale {
  name: string;
  colors: string[];
}

/** One half of a theme comparison: a screen on its own background. */
export interface ThemePanel {
  label: L;
  /** background of the panel (#rrggbb) */
  field: string;
  dark?: boolean;
  media: Media;
}

/** Width of a bento cell on the 12-column grid (large screens); 12 is a full row from tablets up. */
export type BentoSpan = 3 | 4 | 5 | 6 | 12;

interface BentoBase {
  label: L;
  span: BentoSpan;
}

/**
 * One cell of the design-system bento: colour scales, a single image on a card, a light/dark pair,
 * an image that is the whole cell, or full-bleed colour blocks.
 */
export type BentoCell =
  | (BentoBase & { type: "scales"; scales: ColourScale[]; roles?: Swatch[] })
  | (BentoBase & { type: "media"; media: Media; lines?: L<string[]> })
  | (BentoBase & { type: "theme"; panels: ThemePanel[] })
  /** the image fills the whole cell edge to edge, no padding, no visible label */
  | (BentoBase & { type: "image"; media: Media })
  /** full-bleed colour blocks stacked vertically, each with its name and hex in a corner */
  | (BentoBase & { type: "colours"; swatches: Swatch[] })
  /** a column of cells stacked top to bottom (as in a two-column bento); a colour cell in it grows to even out the two columns */
  | (BentoBase & { type: "stack"; cells: StackedCell[] });

/** A cell inside a stack: any cell but another stack. Its own span is not used. */
export type StackedCell = Exclude<BentoCell, { type: "stack" }>;

/** How the images of a `media` block sit side by side: one per row, or two, three or four in a row. */
/** `strip`: images of different proportions in one row at one height, over the full width (the same page at several breakpoints). */
export type MediaLayout = "full" | "two" | "three" | "four" | "strip";

export type Block =
  | { kind: "text"; paragraphs: L<string[]> }
  | { kind: "list"; items: L<string[]>; style?: "bullets" | "chips" }
  | { kind: "steps"; steps: L<Step[]> }
  | { kind: "cards"; items: L<Card[]>; numbered?: boolean; columns?: 2 | 3 }
  | { kind: "columns"; items: L<Column[]>; numbered?: boolean; chips?: boolean; stack?: boolean }
  | { kind: "timeline"; units: L<string[]>; bars: TimelineBar[] }
  | { kind: "bento"; cells: BentoCell[] }
  | { kind: "swatches"; items: Swatch[] }
  | { kind: "metrics"; items: { value?: string; label: L }[] }
  | { kind: "decisions"; items: L<Decision[]> }
  | { kind: "quote"; text: L; cite?: L }
  | { kind: "callout"; title: L; body: L }
  | { kind: "personas"; items: L<Persona[]> }
  | { kind: "journey"; stages: L<JourneyStage[]> }
  | { kind: "flow"; nodes: L<string[]>; label?: L; style?: "steps" | "chips" }
  | { kind: "table"; columns: L<string[]>; rows: L<string[][]> }
  | { kind: "media"; items: Media[]; layout?: MediaLayout; captions?: "above" }
  /** One image at its own proportions. Alone in a section without copy, it is the whole section, edge to edge (as on Behance). */
  | { kind: "image"; media: Media }
  | { kind: "versions"; items: Version[]; boxed?: boolean }
  /** Numbered notes that point into a diagram beside them (the section's `asideDiagram`). */
  | { kind: "legend"; items: L<LegendItem[]> };

export interface LegendItem {
  title: string;
  text: string;
}

/**
 * A phone drawn as a wireframe: top bar with a menu icon and an exam picker, a tab bar,
 * and the side menu beside it. Numbered marks 1–3 point at the top bar, the tab bar and
 * the side menu, in the order of a `legend` block.
 */
export interface AppStructure {
  /** label on the picker in the top bar, e.g. "TYT" */
  picker: string;
  tabs: L<string[]>;
  /** index of the selected tab */
  active?: number;
  menuTitle: L;
  menu: L<string[]>;
  alt: L;
}

/** One product in a product-structure diagram: a small screen preview with its name. */
export interface ProductNode {
  title: L;
  text: L;
  media: Media;
}

/**
 * Three products and how they connect: two entry points on the left (`sources`)
 * whose connectors merge into one labelled edge that ends at `target` on the right.
 * Numbered marks 1–3 on the cards match a `legend` block: sources first, then the target.
 */
export interface ProductStructure {
  kind: "products";
  /** labels above the two columns, e.g. "Customer" and "Business" */
  groups: { sources: L; target: L };
  sources: [ProductNode, ProductNode];
  target: ProductNode;
  /** label on the merged connector, e.g. "Booking" */
  edge: L;
  alt: L;
}

/** A diagram drawn beside a section: the phone wireframe (no `kind`) or the product structure. */
export type AsideDiagram = AppStructure | ProductStructure;

export function isProductStructure(diagram: AsideDiagram): diagram is ProductStructure {
  return "kind" in diagram && diagram.kind === "products";
}

export type BlockKind = Block["kind"];

/** Blocks that span the full content width instead of the reading column. */
export const WIDE_BLOCKS: ReadonlySet<BlockKind> = new Set<BlockKind>([
  "steps",
  "media",
  "image",
  "versions",
  "journey",
  "personas",
  "table",
  "columns",
  "swatches",
  "timeline",
  "bento",
]);

/**
 * Background of a section in the "bands" layout. `paper` is the page itself;
 * `surface` is a white panel; `mist` is a grey one step deeper than the page,
 * for white cards; `ink` is the site's dark panel; `brand` and `accent` come
 * from the project's theme.
 */
export type BandTone = "paper" | "surface" | "mist" | "ink" | "brand" | "accent";

export interface Section {
  type: SectionType;
  /** Optional heading that states the finding ("Patients drop off at payment") instead of the generic label. */
  title?: L;
  /** One or two sentences that open the section. */
  lead?: L;
  blocks?: Block[];
  /* ---- "bands" layout only (ignored by the chapter layout) ---- */
  /** Anchor id; needed when one section type is used more than once. */
  id?: string;
  /** Small label above the heading; defaults to the section type's title. */
  tag?: L;
  tone?: BandTone;
  /** Puts the heading beside the blocks: blocks on the `end` (right) or `start` (left) side. */
  split?: "start" | "end";
  /** Second half of the heading, set in a muted tone ("Four tabs." + "Everything else sits one step back."). */
  titleMuted?: L;
  /** Short labels under the lead, shown as chips. */
  chips?: L<string[]>;
  /** One image beside the whole section (heading and blocks), each taking half the width. */
  aside?: Media;
  /** Side the `aside` sits on from large screens up; `end` (right) by default. */
  asideSide?: "start" | "end";
  /** A drawn diagram in place of the `aside` image: an app's structure, or (`kind: "products"`) how three products connect. */
  asideDiagram?: AsideDiagram;
  /** A small print line under the blocks, e.g. the source of a figure. */
  note?: L;
}

/** Colours a project brings to the "bands" layout (#rrggbb). */
export interface ProjectTheme {
  brand: string;
  brandInk: string;
  accent: string;
  accentInk: string;
  /** the product's main action colour (its button colour), when it is not the accent; used for the live link */
  primary?: string;
  primaryInk?: string;
}

/** The quick scan: three short answers shown right after the cover. */
export interface Glance {
  challenge: L;
  approach: L;
  outcome: L;
}
