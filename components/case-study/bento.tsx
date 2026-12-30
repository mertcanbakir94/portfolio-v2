import { darkVariantOf } from "@/lib/case-study/dark-variants";
import { CaseImage } from "@/components/case-study/case-image";
import { withoutMark } from "@/lib/site-content/protected-media";
import { contrastRatio } from "@/lib/color";
import { SwipeScroller } from "@/components/ui/swipe-scroller";
import type { Locale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dictionary";
import type { BentoCell, BentoSpan, ColourScale, Media, Swatch, ThemePanel } from "@/lib/case-study/types";
import { Reveal } from "@/components/ui/reveal";

/** Least contrast a swatch's name and value need on its colour (WCAG AA, small text). */
const SWATCH_TEXT_MIN_CONTRAST = 4.5;
const INK = "#0a0a0a";

/**
 * White or ink, whichever reads better on the swatch. On a mid-tone where neither reaches AA
 * (a bright violet or indigo), the text sits on a faint chip of its opposite so it still reads.
 */
function swatchInk(hex: string): { text: string; chip: string } {
  const white = contrastRatio("#ffffff", hex) ?? 0;
  const ink = contrastRatio(INK, hex) ?? 21;
  const useWhite = white >= ink;
  const chip = Math.max(white, ink) < SWATCH_TEXT_MIN_CONTRAST ? `-mx-1.5 rounded px-1.5 ${useWhite ? "bg-black/25" : "bg-white/45"}` : "";
  return { text: useWhite ? "text-white" : "text-ink", chip };
}

/** seconds between two cells as they come in */
const CELL_STAGGER = 0.06;

interface BentoProps {
  cells: BentoCell[];
  locale: Locale;
}

/* Width of a cell on the 12-column grid from lg up. On tablets the grid has two columns and the wide cells take both. */
const SPAN: Record<BentoSpan, string> = {
  3: "lg:col-span-3",
  4: "lg:col-span-4",
  5: "sm:col-span-2 lg:col-span-5",
  6: "sm:col-span-2 lg:col-span-6",
  12: "sm:col-span-2 lg:col-span-12",
};
const GRID_COLUMNS = 12;
/** Width of the whole grid from lg up, in px: the site's content width. */
const GRID_MAX_W = 1200;
/** From this span up a cell takes both columns of the tablet grid. */
const WIDE_SPAN = 5;

/** Widest a bento image is drawn (a cell six columns wide, minus its padding). */
const CELL_SIZES = "(min-width: 1024px) 540px, (min-width: 640px) 50vw, 92vw";
/** A cell that takes the whole row. Its image is a strip of small things (a row of icons), far wider than it is tall. */
const FULL_ROW: BentoSpan = 12;
/** Padding of a card from sm up (`sm:p-6`), in px. */
const CARD_PAD = 24;
/** Narrowest a strip is drawn. In a narrower cell it keeps this width and scrolls sideways, so its content stays large enough to read. */
const STRIP_MIN_W = "min-w-[640px]";
/** From a 1280px viewport the grid has its full width and the strip fills its card; below that it is at most the viewport wide, and never renders below STRIP_MIN_W. */
const STRIP_SIZES = `(min-width: 1280px) ${GRID_MAX_W - 2 * CARD_PAD}px, max(100vw, 640px)`;
/** Widest a phone screen is drawn inside a theme panel. */
const THEME_SCREEN_MAX_W = "max-w-[150px]";
const THEME_SCREEN_SIZES = "150px";

/** A cell drawn as a card: a label on top, then what it shows. */
type CardCell = Extract<BentoCell, { type: "scales" | "media" | "theme" }>;
type ImageCell = Extract<BentoCell, { type: "image" }>;
type ColoursCell = Extract<BentoCell, { type: "colours" }>;
type StackCell = Extract<BentoCell, { type: "stack" }>;

/** A cell without a card has no visible label: with no image file, or no colours, there is nothing to show and it is left out. */
function hasContent(cell: BentoCell): boolean {
  if (cell.type === "image") return Boolean(cell.media.src);
  if (cell.type === "colours") return cell.swatches.length > 0;
  if (cell.type === "stack") return cell.cells.some(hasContent);
  return true;
}

/** The design system at a glance: a few cells on one grid, each showing one thing. */
export function Bento({ cells, locale }: BentoProps) {
  return (
    // tablets only: a narrow cell that would sit alone beside an empty slot (as in a 3 + 6 + 3 row) is pulled up next to
    // the one before it. Phones have one column and the 12-column grid is laid out by the author, so both keep the written order.
    <ul className="grid gap-[var(--gutter)] sm:grid-cols-2 sm:max-lg:grid-flow-dense lg:grid-cols-12">
      {cells.filter(hasContent).map((c, i) => (
        <BentoCellView key={c.label.en} cell={c} delay={i * CELL_STAGGER} locale={locale} />
      ))}
    </ul>
  );
}

interface CellProps<T extends BentoCell> {
  cell: T;
  /** seconds before the cell comes in */
  delay: number;
  locale: Locale;
  /** the cell sits in a stack: it takes no grid span; a colour cell grows to fill what the column has left, images keep their ratio */
  stacked?: boolean;
}

function BentoCellView({ cell: c, delay, locale, stacked = false }: CellProps<BentoCell>) {
  if (c.type === "stack") return <StackCellView cell={c} delay={delay} locale={locale} />;
  if (c.type === "image") return <ImageCellView cell={c} delay={delay} locale={locale} stacked={stacked} />;
  if (c.type === "colours") return <ColoursCellView cell={c} delay={delay} locale={locale} stacked={stacked} />;
  return (
    <Reveal as="li" delay={delay} className={`on-surface flex min-w-0 flex-col gap-4 rounded-[24px] p-5 ring-1 ring-inset ring-line-ink sm:p-6 ${stacked ? "" : SPAN[c.span]}`}>
      <p className="text-sm font-medium text-fog-ink">{c.label[locale]}</p>
      <BentoBody cell={c} locale={locale} />
    </Reveal>
  );
}

/* A cell that is one image or one stack of colours has no card around it: its content runs to the rounded edge. */
const BLEED_CELL = "min-w-0 overflow-hidden rounded-shot sm:rounded-[24px]";

/** Width a full-bleed image is drawn at: its share of the grid from lg up, one or both tablet columns, the screen on phones. */
function bleedSizes(span: BentoSpan): string {
  const desktop = Math.round((GRID_MAX_W * span) / GRID_COLUMNS);
  return `(min-width: 1024px) ${desktop}px, (min-width: 640px) ${span >= WIDE_SPAN ? "100vw" : "50vw"}, 100vw`;
}

/** A column of cells, one above the other; the next column of the grid sits beside it. */
function StackCellView({ cell: c, delay, locale }: CellProps<StackCell>) {
  return (
    <li className={`flex min-w-0 ${SPAN[c.span]}`}>
      <ul aria-label={c.label[locale]} className="flex w-full flex-col gap-[var(--gutter)]">
        {c.cells.filter(hasContent).map((child, i) => (
          <BentoCellView key={child.label.en} cell={child} delay={delay + i * CELL_STAGGER} locale={locale} stacked />
        ))}
      </ul>
    </li>
  );
}

/** An image that is the whole cell. Its label is only read out, as the figure's caption. */
function ImageCellView({ cell: c, delay, locale, stacked = false }: CellProps<ImageCell>) {
  if (!c.media.src) return null;
  return (
    // flex: the figure takes the cell's full height, also when a taller neighbour stretches the row
    <Reveal as="li" delay={delay} className={`flex ${BLEED_CELL} ${stacked ? "" : SPAN[c.span]}`}>
      {/* relative: the image fills the figure, its direct parent */}
      <figure className="relative m-0 w-full">
        {/* the ratio gives the cell its least height; beside a taller cell it stretches with the row, and the image still covers it */}
        <div aria-hidden style={{ aspectRatio: c.media.ratio }} />
        <CaseImage src={c.media.src} alt={c.media.alt[locale]} fill sizes={bleedSizes(c.span)} className="object-cover" />
        <figcaption className="sr-only">{c.label[locale]}</figcaption>
      </figure>
    </Reveal>
  );
}

/**
 * Colour blocks that fill the cell, each with its name in the top corner and its value in the bottom one.
 * Stacked on top of each other; in a stack (a wide, short cell) they sit side by side from sm up.
 */
function ColoursCellView({ cell: c, delay, locale, stacked = false }: CellProps<ColoursCell>) {
  return (
    <Reveal as="li" delay={delay} className={`flex flex-col ${BLEED_CELL} ${stacked ? "lg:flex-1" : SPAN[c.span]}`}>
      <p className="sr-only">{c.label[locale]}</p>
      <ul className={`flex flex-1 flex-col ${stacked ? "sm:flex-row" : ""}`}>
        {c.swatches.map((s) => (
          // white text where it has enough contrast on the colour, ink elsewhere. From lg the stack sits beside image cells
          // and must not make their row taller (the images would be cropped), so a block only asks for the height of its two lines.
          <li key={s.value + s.name.en} className={`flex min-h-24 flex-1 flex-col items-start justify-between px-5 py-4 text-sm leading-5 lg:min-h-auto ${swatchInk(s.value).text}`} style={{ background: s.value }}>
            <span className={`font-medium ${swatchInk(s.value).chip}`}>{s.name[locale]}</span>
            <span className={`tabular ${swatchInk(s.value).chip}`}>{s.value}</span>
          </li>
        ))}
      </ul>
    </Reveal>
  );
}

function BentoBody({ cell, locale }: { cell: CardCell; locale: Locale }) {
  if (cell.type === "scales") return <Scales scales={cell.scales} roles={cell.roles} locale={locale} />;
  if (cell.type === "theme") return <ThemePanels panels={cell.panels} locale={locale} />;
  return (
    <>
      <div className="flex flex-1 items-center">
        <CellImage media={cell.media} locale={locale} strip={cell.span === FULL_ROW} />
      </div>
      {cell.lines && (
        <p className="flex flex-col gap-0.5 text-sm leading-snug">
          {cell.lines[locale].map((line, i) => (
            <span key={line} className={i === 0 ? "font-medium" : "text-fog-ink"}>
              {line}
            </span>
          ))}
        </p>
      )}
    </>
  );
}

/** "232 / 172" → [232, 172]; a ratio that does not parse gives no intrinsic size. */
function intrinsicSize(ratio: string): [number, number] | undefined {
  const [w, h] = ratio.split("/").map((part) => Number(part.trim()));
  return w && h ? [w, h] : undefined;
}

interface CellImageProps {
  media: Media;
  locale: Locale;
  /** the image is the strip of a full-row cell: on narrow screens it keeps a least width and scrolls sideways */
  strip: boolean;
}

/** One image in a cell. Vector files are drawn at their own size; raster files fill the cell's width. */
function CellImage({ media: m, locale, strip }: CellImageProps) {
  if (!m.src) return null;
  if (withoutMark(m.src).endsWith(".svg")) {
    const size = intrinsicSize(m.ratio);
    const src = withoutMark(m.src);
    const dark = darkVariantOf(src);
    const shared = { alt: m.alt[locale], width: size?.[0], height: size?.[1], loading: "lazy", decoding: "async" } as const;
    // next/image does not optimise SVG; a plain img keeps the file as it is
    /* eslint-disable @next/next/no-img-element, jsx-a11y/alt-text */
    return (
      <>
        <img {...shared} src={src} className={`h-auto max-w-full ${dark ? "dark:hidden" : ""}`} />
        {dark && <img {...shared} src={dark} className="hidden h-auto max-w-full dark:block" />}
      </>
    );
    /* eslint-enable @next/next/no-img-element, jsx-a11y/alt-text */
  }
  if (strip) {
    return (
      // as a panning image does (media.tsx): the strip scrolls in its own box, never the page; focusable so the keyboard can scroll it
      <SwipeScroller role="group" aria-label={getDict(locale).cs.scrollImage} focusable className="no-bar w-full overflow-x-auto overflow-y-hidden rounded-shot sm:rounded-[16px]">
        <div className={`relative ${STRIP_MIN_W}`} style={{ aspectRatio: m.ratio }}>
          <CaseImage src={m.src} alt={m.alt[locale]} fill sizes={STRIP_SIZES} className="object-cover" />
        </div>
      </SwipeScroller>
    );
  }
  return (
    <div className="relative w-full overflow-hidden rounded-shot sm:rounded-[16px]" style={{ aspectRatio: m.ratio }}>
      <CaseImage src={m.src} alt={m.alt[locale]} fill sizes={CELL_SIZES} className="object-cover" />
    </div>
  );
}

function Scales({ scales, roles, locale }: { scales: ColourScale[]; roles?: Swatch[]; locale: Locale }) {
  return (
    <>
      <div className="flex flex-1 flex-col justify-center gap-3">
        {scales.map((s) => (
          <div key={s.name}>
            <div aria-hidden className="flex h-11 overflow-hidden rounded-[12px]">
              {s.colors.map((c) => (
                <span key={c} className="flex-1" style={{ background: c }} />
              ))}
            </div>
            <p className="tabular mt-1.5 text-[0.8125rem] text-fog-ink">{s.name}</p>
          </div>
        ))}
      </div>
      {roles && (
        <ul className="flex flex-wrap gap-x-4 gap-y-1.5 text-[0.8125rem]">
          {roles.map((r) => (
            <li key={r.value + r.name.en} className="flex items-center gap-2">
              {/* the hairline keeps a near-white token visible on the white cell */}
              <span aria-hidden className="h-3.5 w-3.5 rounded-full ring-1 ring-inset ring-line-ink" style={{ background: r.value }} />
              {r.name[locale]}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

/** Where the fade at the bottom of a theme screen begins, as a share of its height. */
const SCREEN_FADE_FROM = "74%";

/** A gradient from fully clear to the panel colour; `field` is #rrggbb, so "00" makes it transparent. */
function screenFade(field: string): string {
  return `linear-gradient(to bottom, ${field}00 ${SCREEN_FADE_FROM}, ${field})`;
}

/** The same screen in each theme, whole and side by side, each on its own background. */
function ThemePanels({ panels, locale }: { panels: ThemePanel[]; locale: Locale }) {
  return (
    <div className="grid flex-1 grid-cols-2 gap-2">
      {panels.map((p) => (
        <figure key={p.label.en} className="m-0 flex flex-col gap-2.5 rounded-[16px] p-3" style={{ background: p.field }}>
          <figcaption className={`w-fit rounded-full px-2.5 py-1 text-xs font-medium ${p.dark ? "bg-white/15 text-white" : "bg-white text-ink"}`}>{p.label[locale]}</figcaption>
          {p.media.src && (
            <div className="flex flex-1 items-center justify-center">
              <div className={`relative w-full ${THEME_SCREEN_MAX_W} overflow-hidden rounded-[14px] ring-1 ${p.dark ? "ring-white/15" : "ring-ink/10"}`} style={{ aspectRatio: p.media.ratio }}>
                <CaseImage src={p.media.src} alt={p.media.alt[locale]} fill sizes={THEME_SCREEN_SIZES} className="object-cover" />
                {/* a screen is one viewport of a longer page: its last part fades into the panel instead of ending in a hard cut */}
                <span aria-hidden className="absolute inset-0" style={{ background: screenFade(p.field) }} />
              </div>
            </div>
          )}
        </figure>
      ))}
    </div>
  );
}
