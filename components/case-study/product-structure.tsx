/* ============================================================
   Three products and how they connect, drawn: two entry points
   on the left, whose connectors merge into one labelled edge
   that ends at the product on the right.
   Unlike the app-structure diagram this one is built from HTML
   boxes: the cards hold real screen previews (optimised images)
   and a long product name must be able to wrap. Every length is
   a share of the figure's own width (cqw), so the figure still
   scales down as one piece, type included, and never reflows.
   On phones it stops scaling at 480px and scrolls sideways instead.
   Coordinates follow the Figma diagram (592 × 540).
   ============================================================ */
import type { CSSProperties } from "react";
import { CaseImage } from "@/components/case-study/case-image";
import { SwipeScroller } from "@/components/ui/swipe-scroller";
import type { Locale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dictionary";
import type { ProductNode, ProductStructure } from "@/lib/case-study/types";
import {
  CORNER_R,
  GROUP_LABEL_Y,
  SOURCE_CARDS,
  SOURCE_PREVIEW_H,
  SOURCE_X,
  TARGET_CARD,
  TARGET_PREVIEW_H,
  TARGET_X,
  TRUNK_X,
  VIEW_H,
  VIEW_W,
  cqw,
  structureConnectors,
  type Box,
} from "@/lib/case-study/product-structure-layout";

/* The figure is a panel of its own on any band, so its colours are the theme's, not the band's. */
const INK = "var(--color-fg)";
const MUTED = "var(--color-fog-ink)";
const CARD_FILL = "var(--color-inset)";
const CARD_EDGE = "color-mix(in srgb, var(--color-fg) 6%, transparent)";
/** the soft brand tint behind a screen preview */
const PREVIEW_FILL = "#E0EAFF";
const BRAND = "var(--case-brand, #0A0A0A)";

const PANEL_R = 28;
const CARD_R = 20;
const BADGE = { inset: 12, size: 28, font: 12 };
const EDGE_LABEL = { h: 32, minW: 80, padX: 11.5, border: 1.5, font: 14 };
const STROKE_W = 1.5;
/** radius of the dot where a connector leaves its card */
const DOT_R = 3.5;

/**
 * Narrowest the panel is drawn on phones, in px. Every length inside is a share of its width, type included:
 * any narrower and the text falls below about 10px, so from here down the panel keeps this width and scrolls sideways.
 */
const MIN_W = 480;
/**
 * The least width applies while the figure has the row to itself (below lg). Beside its text, from lg up,
 * its column is never narrower than about 458px: holding 480px there would only cut the panel's edge off
 * for the sake of a few pixels, so the figure keeps scaling with its column.
 */
const MIN_W_CLASS = "max-lg:min-w-[480px]";
/** Just under the panel's own corner radius at its narrowest (21.7px at 458px wide): the scroll box cuts the panel only where the panel runs out of the box. */
const SCROLL_BOX_R = 20;

/** width of a card's preview on the 592px canvas */
const PREVIEW_W = SOURCE_CARDS[0].w;
/** A preview is 208 of the figure's 592px: about a third of the viewport on phones, never more than 208px and never less than its share of MIN_W. */
const PREVIEW_SIZES = `(min-width: 640px) ${PREVIEW_W}px, max(36vw, ${Math.ceil((PREVIEW_W * MIN_W) / VIEW_W)}px)`;

const CONNECTORS = structureConnectors(SOURCE_CARDS, TARGET_CARD, TRUNK_X, CORNER_R);

interface ProductStructureDiagramProps {
  data: ProductStructure;
  locale: Locale;
}

export function ProductStructureDiagram({ data, locale }: ProductStructureDiagramProps) {
  const panel: CSSProperties = { aspectRatio: `${VIEW_W} / ${VIEW_H}`, borderRadius: cqw(PANEL_R), color: INK };
  return (
    <figure className="m-0 mx-auto w-full max-w-[592px]">
      <StackedStructure data={data} locale={locale} />
      {/* from sm up: the drawn diagram. Below sm the stacked version above stands in for it. */}
      <div className="hidden sm:block">
      {/* on a phone the panel keeps MIN_W and scrolls sideways in this box, never the page, as a panning image does (media.tsx);
          focusable so the keyboard can scroll it */}
      <SwipeScroller role="group" aria-label={getDict(locale).cs.scrollImage} focusable className="no-bar overflow-x-auto overflow-y-hidden" style={{ borderRadius: SCROLL_BOX_R }}>
        {/* the container the cqw lengths below are measured against */}
        <div className={`@container ${MIN_W_CLASS}`}>
          {/* one image to assistive tech, like the app-structure diagram: the description names the products, so the texts inside stay hidden */}
          <div role="img" aria-label={data.alt[locale]} className="on-surface relative overflow-hidden" style={panel}>
            <div aria-hidden className="absolute inset-0">
              <GroupLabel x={SOURCE_X} text={data.groups.sources[locale]} />
              <GroupLabel x={TARGET_X} text={data.groups.target[locale]} />
              {/* numbered in the order of the legend: the two sources, then the target */}
              <NodeCard node={data.sources[0]} box={SOURCE_CARDS[0]} previewH={SOURCE_PREVIEW_H} mark={1} locale={locale} />
              <NodeCard node={data.sources[1]} box={SOURCE_CARDS[1]} previewH={SOURCE_PREVIEW_H} mark={2} locale={locale} />
              <NodeCard node={data.target} box={TARGET_CARD} previewH={TARGET_PREVIEW_H} mark={3} locale={locale} />
              <Connectors />
              <EdgeLabel text={data.edge[locale]} />
            </div>
          </div>
        </div>
      </SwipeScroller>
      </div>
    </figure>
  );
}

/**
 * Phones: the same structure read top to bottom, at real type sizes, instead of a 480px panel that scrolled
 * sideways with the business card cut off. The two entry points sit side by side, their lines join into
 * the labelled edge, and it points down to the product they end in.
 */
function StackedStructure({ data, locale }: ProductStructureDiagramProps) {
  return (
    <div role="img" aria-label={data.alt[locale]} className="on-surface rounded-[24px] p-4 sm:hidden" style={{ color: INK }}>
      <div aria-hidden>
        <p className="mb-2.5 text-[0.75rem] uppercase tracking-[0.08em]" style={{ color: MUTED }}>
          {data.groups.sources[locale]}
        </p>
        <div className="grid grid-cols-2 gap-2.5">
          <StackedCard node={data.sources[0]} mark={1} locale={locale} />
          <StackedCard node={data.sources[1]} mark={2} locale={locale} />
        </div>
        {/* two branches that merge, the edge's name, and an arrow down */}
        <svg viewBox="0 0 300 28" preserveAspectRatio="none" className="block h-7 w-full" fill="none" style={{ stroke: BRAND }} strokeWidth={STROKE_W} vectorEffect="non-scaling-stroke">
          <path d="M75 0V10Q75 16 81 16H219Q225 16 225 10V0M150 16V28" vectorEffect="non-scaling-stroke" />
        </svg>
        <div className="flex justify-center">
          <span className="grid h-8 min-w-20 place-items-center rounded-full bg-surface px-3 text-sm font-medium leading-none text-fg" style={{ border: `${STROKE_W}px solid ${BRAND}` }}>
            {data.edge[locale]}
          </span>
        </div>
        <svg viewBox="0 0 20 30" className="mx-auto block h-[30px] w-5" fill="none" style={{ stroke: BRAND }} strokeWidth={STROKE_W} strokeLinecap="round" strokeLinejoin="round">
          <path d="M10 0V28M5 23L10 28L15 23" />
        </svg>
        <p className="mb-2.5 mt-1 text-[0.75rem] uppercase tracking-[0.08em]" style={{ color: MUTED }}>
          {data.groups.target[locale]}
        </p>
        <StackedCard node={data.target} mark={3} locale={locale} wide />
      </div>
    </div>
  );
}

function StackedCard({ node, mark, locale, wide }: { node: ProductNode; mark: number; locale: Locale; wide?: boolean }) {
  return (
    <div className="relative overflow-hidden rounded-[16px]" style={{ background: CARD_FILL, border: `1px solid ${CARD_EDGE}` }}>
      <div className="relative" style={{ aspectRatio: wide ? "208 / 90" : "208 / 112", background: PREVIEW_FILL }}>
        {node.media.src && <CaseImage src={node.media.src} alt="" fill sizes={wide ? "92vw" : "46vw"} className="object-cover object-top" />}
      </div>
      <span className="tabular absolute left-2 top-2 grid h-6 w-6 place-items-center rounded-full text-[0.6875rem] font-semibold leading-none text-white" style={{ background: BRAND }}>
        {mark}
      </span>
      <div className="px-3 pb-3 pt-2.5">
        <p className="text-[0.9375rem] font-semibold leading-snug tracking-[-0.01em]">{node.title[locale]}</p>
        <p className="mt-0.5 text-[0.8125rem] leading-snug" style={{ color: MUTED }}>
          {node.text[locale]}
        </p>
      </div>
    </div>
  );
}

function GroupLabel({ x, text }: { x: number; text: string }) {
  const style: CSSProperties = { left: cqw(x), top: cqw(GROUP_LABEL_Y), fontSize: cqw(13), lineHeight: cqw(20), letterSpacing: "0.08em", color: MUTED };
  return (
    <span className="absolute whitespace-nowrap uppercase" style={style}>
      {text}
    </span>
  );
}

interface NodeCardProps {
  node: ProductNode;
  /** where the card sits; its height is the least it takes, a title on two lines makes it taller */
  box: Box;
  previewH: number;
  /** the number in the badge, matching the legend beside the diagram */
  mark: number;
  locale: Locale;
}

function NodeCard({ node, box, previewH, mark, locale }: NodeCardProps) {
  const card: CSSProperties = {
    left: cqw(box.x),
    top: cqw(box.y),
    width: cqw(box.w),
    minHeight: cqw(box.h),
    borderRadius: cqw(CARD_R),
    background: CARD_FILL,
    border: `1px solid ${CARD_EDGE}`,
  };
  const badge: CSSProperties = { left: cqw(BADGE.inset), top: cqw(BADGE.inset), width: cqw(BADGE.size), height: cqw(BADGE.size), fontSize: cqw(BADGE.font), background: BRAND };
  return (
    <div className="absolute overflow-hidden" style={card}>
      <div className="relative" style={{ height: cqw(previewH), background: PREVIEW_FILL }}>
        {/* decorative here: the figure's own description stands for the whole drawing */}
        {node.media.src && <CaseImage src={node.media.src} alt="" fill sizes={PREVIEW_SIZES} className="object-cover object-top" />}
      </div>
      <span className="tabular absolute grid place-items-center rounded-full font-semibold leading-none text-white" style={badge}>
        {mark}
      </span>
      <div style={{ padding: `${cqw(14)} ${cqw(16)} ${cqw(16)}` }}>
        <p className="font-semibold" style={{ fontSize: cqw(18), lineHeight: cqw(25), letterSpacing: "-0.01em" }}>
          {node.title[locale]}
        </p>
        <p style={{ marginTop: cqw(2), fontSize: cqw(14), lineHeight: cqw(21), color: MUTED }}>{node.text[locale]}</p>
      </div>
    </div>
  );
}

/** The two branches, the merged edge and its arrowhead, drawn over the cards on the figure's own canvas. */
function Connectors() {
  return (
    <svg viewBox={`0 0 ${VIEW_W} ${VIEW_H}`} className="pointer-events-none absolute inset-0 h-full w-full" fill="none" style={{ stroke: BRAND }} strokeWidth={STROKE_W} strokeLinecap="round" strokeLinejoin="round">
      {CONNECTORS.branches.map((d) => (
        <path key={d} d={d} />
      ))}
      <path d={CONNECTORS.edge} />
      <path d={CONNECTORS.head} />
      {CONNECTORS.starts.map((p) => (
        <circle key={p.y} cx={p.x} cy={p.y} r={DOT_R} stroke="none" style={{ fill: BRAND }} />
      ))}
    </svg>
  );
}

/** The name of the merged edge, in a pill centred where the two branches meet. */
function EdgeLabel({ text }: { text: string }) {
  const style: CSSProperties = {
    left: cqw(CONNECTORS.junction.x),
    top: cqw(CONNECTORS.junction.y),
    height: cqw(EDGE_LABEL.h),
    minWidth: cqw(EDGE_LABEL.minW),
    padding: `0 ${cqw(EDGE_LABEL.padX)}`,
    border: `${cqw(EDGE_LABEL.border)} solid ${BRAND}`,
    fontSize: cqw(EDGE_LABEL.font),
  };
  return (
    <span className="absolute grid -translate-x-1/2 -translate-y-1/2 place-items-center whitespace-nowrap rounded-full bg-surface font-medium leading-none text-fg" style={style}>
      {text}
    </span>
  );
}
