/* What a case study actually shows. Empty image slots are a development aid:
   they render in dev so you can see where screens go, and disappear in
   production so visitors never see "image coming soon" frames. A section
   whose only content is empty slots disappears with them. */
import type { Block, Media, Section } from "@/lib/case-study/types";

export const SHOW_EMPTY_SLOTS = process.env.NODE_ENV !== "production";

export function hasMedia(m: Media): boolean {
  return Boolean(m.src || (m.placeholder && SHOW_EMPTY_SLOTS));
}

/**
 * Keys that do not count as copy: settings that describe a block's look, and the small
 * names a section template fills in ahead of the content (a column's kicker).
 */
const LAYOUT_KEYS: ReadonlySet<string> = new Set(["kind", "style", "layout", "frame", "ratio", "fit", "sentiment", "captions", "tone", "kicker"]);

/** True when a value holds any non-empty text outside the layout settings. */
function hasCopy(value: unknown): boolean {
  if (typeof value === "string") return value.trim() !== "";
  if (Array.isArray(value)) return value.some(hasCopy);
  if (typeof value === "object" && value !== null) return Object.entries(value).some(([key, item]) => !LAYOUT_KEYS.has(key) && hasCopy(item));
  return false;
}

export function isBlockVisible(b: Block): boolean {
  if (b.kind === "media") return b.items.some(hasMedia);
  if (b.kind === "image") return hasMedia(b.media);
  if (b.kind === "versions") return b.items.some((v) => hasMedia(v.media));
  // a table is shown for its rows; headings alone are a template's empty frame
  if (b.kind === "table") return hasCopy(b.rows);
  // A block added from a section template starts blank in the panel; it stays off the page until it has copy.
  return hasCopy(b);
}

const keepWithCopy = <T>(list: { en: T[]; tr: T[] }): { en: T[]; tr: T[] } => ({ en: list.en.filter(hasCopy), tr: list.tr.filter(hasCopy) });

/**
 * A partly filled template block without its still-empty parts: columns that have only
 * their template name (MoSCoW's "Could have" before it gets entries), and blank table rows.
 * Returns a new block; any other block is returned as it is.
 */
export function withoutEmptyParts(b: Block): Block {
  if (b.kind === "columns") return { ...b, items: keepWithCopy(b.items) };
  if (b.kind === "table") return { ...b, rows: keepWithCopy(b.rows) };
  return b;
}

export function visibleBlocks(blocks: Block[] = []): Block[] {
  return blocks.map(withoutEmptyParts).filter(isBlockVisible);
}

export function isSectionVisible(s: Section): boolean {
  return Boolean(s.lead || s.title) || visibleBlocks(s.blocks).length > 0;
}

/**
 * The image of a section that shows nothing else: one `image` block, no heading, copy or side image.
 * Such a section is drawn as the image alone, edge to edge, without the heading its type would give it.
 */
export function soleImage(s: Section): Media | undefined {
  if (s.title || s.titleMuted || s.lead || s.note || s.chips || s.aside || s.asideDiagram) return undefined;
  const blocks = visibleBlocks(s.blocks);
  return blocks.length === 1 && blocks[0].kind === "image" ? blocks[0].media : undefined;
}

/** A clip with named moments: everything the stepped layouts need. */
export type SteppedClip = Media & Required<Pick<Media, "src" | "video" | "cues">>;

/** The clip of a section whose only block is one clip with `cues`: it is drawn with its steps. */
export function steppedClip(blocks: readonly Block[]): SteppedClip | undefined {
  const [block, ...more] = blocks;
  if (more.length || block?.kind !== "media" || block.items.length !== 1) return undefined;
  const [media] = block.items;
  const frame = media.frame ?? "none";
  return (frame === "mockup" || frame === "none") && media.src && media.video && media.cues?.length ? (media as SteppedClip) : undefined;
}

/**
 * The sections in order, with single-image sections that follow one another put in one run: they are
 * drawn as one continuous picture, with no gap between them. Every other section is a run of its own.
 */
export function imageRuns(sections: readonly Section[]): Section[][] {
  const runs: Section[][] = [];
  for (const section of sections) {
    const last = runs.at(-1);
    if (last && soleImage(section) && soleImage(last[0])) last.push(section);
    else runs.push([section]);
  }
  return runs;
}
