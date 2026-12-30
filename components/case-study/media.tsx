import { CaseImage } from "@/components/case-study/case-image";
import type { CSSProperties, ReactNode } from "react";
import { ImageIcon } from "lucide-react";
import { SwipeScroller } from "@/components/ui/swipe-scroller";
import type { Locale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dictionary";
import type { Media, MediaLayout, Version } from "@/lib/case-study/types";
import { hasMedia, type SteppedClip } from "@/lib/case-study/visibility";
import { Reveal } from "@/components/ui/reveal";
import { MotionClip, MotionSteps } from "@/components/case-study/motion-clip";
import { StepsOverClip } from "@/components/case-study/steps-over-clip";
import { Zoomable } from "@/components/case-study/zoomable";
import { PanZoom } from "@/components/case-study/pan-zoom";

/** seconds between two versions as they come in */
const VERSION_STAGGER = 0.08;

/* Images of a gallery come in one after another, each rising a little further than text does. */
/** seconds between two images of a row */
const ITEM_STAGGER = 0.12;
/** px an image rises as it comes in */
const ITEM_RISE = 40;
/**
 * Layouts that put several narrow images in one row (phone screens, wireframes): the grid they form
 * from sm up, and how many images a full row holds. Four-up is two columns on tablets, four from lg.
 */
const ROW_LAYOUT: Record<"three" | "four", { grid: string; perRow: number }> = {
  three: { grid: "sm:grid-cols-3", perRow: 3 },
  four: { grid: "sm:grid-cols-2 lg:grid-cols-4", perRow: 4 },
};
/** With the caption above the image, rows need more air than the column gap: a caption must not sit against the image above it. */
const ROW_GAP_CAPTION_ABOVE = "sm:gap-y-14";

const SIZES: Record<MediaLayout, string> = {
  full: "(min-width: 1280px) 1200px, 100vw",
  two: "(min-width: 640px) 50vw, 100vw",
  three: "(min-width: 640px) 33vw, 100vw",
  four: "(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw",
  strip: "(min-width: 1280px) 720px, (min-width: 640px) 60vw, 100vw",
};

interface FigureProps {
  media: Media;
  locale: Locale;
  sizes: string;
  /** name and note sit above the image, set larger, instead of under it */
  captionAbove?: boolean;
  /** the gallery already draws the ground this `stage` image stands on */
  onStage?: boolean;
}

/** Widest a phone screen is drawn; the caption under a bare device keeps the same width. */
const DEVICE_MAX_W = "max-w-[260px]";
/** Widest a device render is drawn: the phone's body is part of the image, so it gets a little more than a bare screen. */
const MOCKUP_MAX_W = "max-w-[280px]";
const MOCKUP_MAX_W_PX = "280px";

/** Narrowest a panning image is drawn before it starts to scroll sideways. */
const PAN_MIN_W = "min-w-[880px]";
/** A panning image never renders below PAN_MIN_W, so phones must not be served a phone-width file. */
const PAN_SIZES = "(min-width: 1280px) 1200px, max(100vw, 880px)";
/** Widest a phone is drawn on a stage: on phones it stays smaller than the screen it is seen on. */
const STAGE_PHONE_MAX_W = "max-w-[210px] sm:max-w-[260px]";
/** An image shown whole keeps a margin, so it never touches the edge of its box. */
const CONTAIN = "object-contain p-[7%]";

/** One image (or template placeholder) with an optional device frame, numbered annotations and caption. */
export function MediaFigure({ media: m, locale, sizes, captionAbove = false, onStage = false }: FigureProps) {
  if (!hasMedia(m)) return null;
  const frame = m.frame ?? "none";
  const notes = m.annotations ?? [];
  const isMockup = frame === "mockup";
  // a device render brings its own ground (the colour of the band it was exported on), so nothing is drawn behind it
  const ground = isMockup || frame === "stage" ? "transparent" : (m.field ?? "var(--color-paper-2)");
  const narrow = frame === "device" ? `mx-auto w-full ${DEVICE_MAX_W}` : isMockup ? `mx-auto w-full ${MOCKUP_MAX_W}` : "";
  // column-reverse keeps the image first in the markup while the caption shows above it; in a row of figures
  // the images then line up along the bottom and each caption starts at the top of its column
  const flow = captionAbove ? "h-full flex-col-reverse gap-6" : "flex-col gap-3";

  const canvas = (
    <div className="relative w-full overflow-hidden" style={{ aspectRatio: m.ratio, background: ground }}>
      {m.src ? (
        <CaseImage src={m.src} alt={m.alt[locale]} fill sizes={m.pan ? PAN_SIZES : sizes} className={m.fit === "contain" ? CONTAIN : "object-cover"} />
      ) : (
        <Placeholder label={m.placeholder?.[locale] ?? ""} ratio={m.ratio} slot={m.slot} />
      )}
      {notes.map((n, i) => (
        <span
          key={i}
          aria-hidden
          className="absolute grid h-7 w-7 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-accent text-xs font-semibold text-accent-ink shadow-[0_0_0_4px_rgba(255,255,255,0.7)]"
          style={{ left: `${n.x}%`, top: `${n.y}%` }}
        >
          {i + 1}
        </span>
      ))}
    </div>
  );

  const panZoom = m.pan && m.src && (
    <PanZoom src={m.src} alt={m.alt[locale]} ratio={m.ratio} compact={ratioOf(m.ratio) <= PAN_CROP_ABOVE} labels={{ ...getDict(locale).cs.explore, close: getDict(locale).sheet.close }}>
      <PanPreview media={m} locale={locale} ground={ground} />
    </PanZoom>
  );

  const staged = isPortrait(m.ratio) ? <div className={`mx-auto w-full ${STAGE_PHONE_MAX_W}`}>{canvas}</div> : panZoom || canvas;

  return (
    // min-w-0: inside a grid, a panning image must scroll in its own box instead of widening the column
    <figure className={`flex min-w-0 ${flow} ${narrow}`}>
      {isMockup &&
        (m.full ? (
          <Zoomable full={m.full} alt={m.alt[locale]} label={getDict(locale).cs.zoom} closeLabel={getDict(locale).sheet.close}>
            {canvas}
          </Zoomable>
        ) : m.video && m.src ? (
          <MotionClip src={m.video} labels={getDict(locale).cs.motion}>
            {canvas}
          </MotionClip>
        ) : (
          canvas
        ))}
      {frame === "browser" && (
        <div className="overflow-hidden rounded-shot bg-surface p-1.5 shadow-[0_1px_0_rgba(10,10,10,0.04)]">
          <div className="flex items-center gap-1.5 px-2.5 pb-2 pt-1" aria-hidden>
            <span className="h-2 w-2 rounded-full bg-fg/15" />
            <span className="h-2 w-2 rounded-full bg-fg/15" />
            <span className="h-2 w-2 rounded-full bg-fg/15" />
          </div>
          <div className="overflow-hidden rounded-md sm:rounded-[12px]">{canvas}</div>
        </div>
      )}
      {frame === "phone" && (
        <div className="grid place-items-center rounded-[22px] bg-surface px-4 py-6 sm:py-8">
          <div className={`w-full ${DEVICE_MAX_W} overflow-hidden rounded-[28px] ring-[6px] ring-device`}>{canvas}</div>
        </div>
      )}
      {/* dark bands lighten the bezel through --device-ring so the phone keeps an edge */}
      {frame === "device" && <div className="overflow-hidden rounded-[28px] ring-[6px] ring-[color:var(--device-ring,var(--color-device))]">{canvas}</div>}
      {frame === "none" && !m.pan && <div className="overflow-hidden rounded-shot">{canvas}</div>}
      {frame === "none" && panZoom}
      {frame === "stage" && (onStage ? staged : <Stage>{staged}</Stage>)}
      {frame === "none" && m.pan && !m.src && (
        // focusable so the image can be scrolled with the keyboard
        <SwipeScroller role="group" aria-label={getDict(locale).cs.scrollImage} focusable className="no-bar overflow-x-auto overflow-y-hidden rounded-shot">
          <div className={PAN_MIN_W}>{canvas}</div>
        </SwipeScroller>
      )}

      {(m.title || m.caption || notes.length > 0) && (
        <figcaption className={`leading-relaxed text-fog-ink ${captionAbove ? "flex-1 text-[0.9375rem]" : "text-sm"} ${isMockup ? "text-center" : ""}`}>
          {/* inherits the band's text colour, so it reads on light and dark panels alike */}
          {m.title && (
            <span className={`block text-[color:var(--band-ink,var(--color-fg))] ${captionAbove ? "mb-1 text-xl font-semibold leading-tight tracking-tight" : "mb-0.5 font-medium"}`}>{m.title[locale]}</span>
          )}
          {notes.length > 0 && (
            <ol className="mb-1.5 grid gap-1 sm:grid-cols-2">
              {notes.map((n, i) => (
                <li key={i} className="flex gap-2 text-fg">
                  <span className="tabular font-semibold text-accent">{i + 1}</span>
                  {n.label[locale]}
                </li>
              ))}
            </ol>
          )}
          {m.caption?.[locale]}
        </figcaption>
      )}
    </figure>
  );
}

/**
 * The ground browser windows and phones stand on, with room around them, so their edges read on any band.
 * The images of one gallery share it. The windows' own corners are small: they only round off the drawn
 * window, whose controls sit close to them.
 */
function Stage({ children }: { children: ReactNode }) {
  return <div className="on-surface rounded-[20px] p-3 [--radius-shot:6px] sm:p-6 sm:[--radius-shot:16px] lg:p-8">{children}</div>;
}

/** A section's clip with its named moments listed as steps under the section's heading: beside a phone, above a wide clip. */
export function ClipSteps({ media: m, head, locale }: { media: SteppedClip; head: ReactNode; locale: Locale }) {
  const cues = m.cues.map(({ at, title, caption }) => ({ at, title: title[locale], caption: caption[locale] }));
  const labels = getDict(locale).cs.motion;
  const beside = m.frame === "mockup";
  // both stills are in the page and load lazily, so the hidden one is never fetched
  const still = (src: string, className: string) => (
    <CaseImage src={src} alt={m.alt[locale]} fill sizes={beside ? MOCKUP_MAX_W_PX : SIZES.full} className={`object-cover ${className}`} />
  );
  const Steps = beside ? MotionSteps : StepsOverClip;
  return (
    <Steps src={m.video} phoneSrc={m.phone?.video} cues={cues} labels={labels} head={head}>
      <div
        className="relative w-full aspect-[var(--clip-phone)] sm:aspect-[var(--clip)]"
        style={{ "--clip": m.ratio, "--clip-phone": m.phone?.ratio ?? m.ratio } as CSSProperties}
      >
        {still(m.src, m.phone ? "max-sm:hidden" : "")}
        {m.phone && still(m.phone.src, "sm:hidden")}
      </div>
    </Steps>
  );
}

/** Wider than this (width / height), a panning image is cropped to PAN_PHONE_RATIO on phones, from its left edge. */
const PAN_CROP_ABOVE = 2;
const PAN_PHONE_RATIO = 4 / 3;

function ratioOf(ratio: string): number {
  const [w, h] = ratio.split("/").map((part) => Number.parseFloat(part));
  return w > 0 && h > 0 ? w / h : 16 / 9;
}

const isPortrait = (ratio: string): boolean => ratioOf(ratio) < 1;

/**
 * The preview of an image opened in the pan & zoom viewer. A very wide canvas would be a thin strip on a
 * phone, so there it shows its first part large (cropped from the left); from sm up it is shown whole.
 */
function PanPreview({ media: m, locale, ground }: { media: Media; locale: Locale; ground: string }) {
  const r = ratioOf(m.ratio);
  const crop = r > PAN_CROP_ABOVE;
  // cropped, the image is drawn as tall as the box, so it is this many viewport widths wide
  const phoneVw = crop ? Math.ceil((100 / PAN_PHONE_RATIO) * r) : 100;
  const sizes = `(min-width: 1280px) 1200px, (min-width: 640px) 100vw, ${phoneVw}vw`;
  return (
    <span
      className="relative block w-full overflow-hidden aspect-[var(--pz-phone)] sm:aspect-[var(--pz)]"
      style={{ "--pz": m.ratio, "--pz-phone": crop ? "4 / 3" : m.ratio, background: ground } as React.CSSProperties}
    >
      <CaseImage src={m.src!} alt="" fill sizes={sizes} className={`object-cover ${crop ? "object-left sm:object-center" : ""}`} />
    </span>
  );
}

/** Pixel size for a ratio such as "1920 / 1080" or "16 / 9": it reserves the space until the file has loaded. */
function intrinsicSize(ratio: string): { width: number; height: number } {
  const width = 1920;
  return { width, height: Math.round(width / ratioOf(ratio)) };
}

/**
 * One image over the full width of its container, as tall as the file is: never cropped and with no
 * frame. The space held while it loads comes from `ratio`; the loaded file's own proportions win.
 */
export function FullImage({ media: m, locale, className = "" }: { media: Media; locale: Locale; className?: string }) {
  if (!m.src) return null;
  return <CaseImage src={m.src} alt={m.alt[locale]} {...intrinsicSize(m.ratio)} sizes="100vw" className={`block h-auto w-full ${className}`} />;
}

/** Empty image slot (development only): what goes here, and the file it is waiting for. */
function Placeholder({ label, ratio, slot }: { label: string; ratio: string; slot?: string }) {
  return (
    <div
      className="absolute inset-0 grid place-items-center p-4 text-center"
      style={{ backgroundImage: "repeating-linear-gradient(135deg, color-mix(in_srgb,var(--color-fg)_5%,transparent) 0 1px, transparent 1px 12px)" }}
    >
      <span className="flex max-w-[30ch] flex-col items-center gap-2">
        <span aria-hidden className="grid h-10 w-10 place-items-center rounded-full bg-surface text-fg/60 shadow-[0_6px_16px_-10px_rgba(10,10,10,0.4)]">
          <ImageIcon className="h-[18px] w-[18px]" strokeWidth={1.75} />
        </span>
        <span className="text-sm font-medium leading-snug text-fg/75">{label}</span>
        <span className="tabular text-[0.6875rem] leading-snug text-fog-ink">
          {ratio.replace(/\s/g, "")}
          {slot && <span className="block break-all font-mono">{slot}</span>}
        </span>
      </span>
    </div>
  );
}

/** Whether every image stands on the shared ground. */
const isStaged = (items: Media[]): boolean => items.every((m) => m.frame === "stage");

/** Stages that end in a desktop window and its phone version: those two share a row, the window in the wider column, and any before them take a row each. */
function endsInWindowAndPhone(items: Media[]): boolean {
  const [desktop, mobile] = items.slice(-2);
  return Boolean(mobile) && isStaged(items) && !isPortrait(desktop.ratio) && isPortrait(mobile.ratio);
}

interface GalleryProps {
  items: Media[];
  layout?: MediaLayout;
  locale: Locale;
  /** `above` puts each image's name and note over it instead of under it */
  captions?: "above";
}

export function Gallery({ items, layout = "full", locale, captions }: GalleryProps) {
  const shown = items.filter(hasMedia);
  if (!shown.length) return null;
  const captionAbove = captions === "above";
  const row = layout === "three" || layout === "four" ? ROW_LAYOUT[layout] : undefined;

  // Three-up and four-up sets (phone screens, wireframes) swipe sideways on phones instead of
  // stacking into a very long column; from sm up they sit in a grid.
  if (row && shown.length > 1) {
    return (
      // phones: the strip runs to the screen edges (never cut short by a frame); cards snap to the centre
      // a swipe moves one card on and centres it, and never scrolls the page at the same time (lib/use-swipe.ts);
      // snap-always does the same for a trackpad or the keyboard
      <SwipeScroller
        items=":scope > *"
        role="group"
        aria-label={getDict(locale).cs.slides}
        focusable
        // dots under the strip on phones only: from sm up the cards sit in a grid
        dots={{ count: shown.length, label: getDict(locale).cs.slides, dotLabel: getDict(locale).cs.slide, className: "sm:hidden" }}
        className={`no-bar flex snap-x snap-mandatory gap-[var(--gutter)] overflow-x-auto max-sm:overflow-y-hidden mx-[calc(50%-50vw)] px-[calc(50vw-50%)] sm:mx-0 sm:grid ${row.grid} sm:overflow-visible sm:px-0 ${captionAbove ? ROW_GAP_CAPTION_ABOVE : ""}`}
      >
        {shown.map((m, i) => (
          // each row comes in from left to right: the delay restarts with every full row
          <Reveal key={m.src ?? m.slot ?? `${i}`} delay={(i % row.perRow) * ITEM_STAGGER} y={ITEM_RISE} className="w-[72vw] max-w-[320px] shrink-0 snap-center snap-always sm:w-auto sm:max-w-none">
            <MediaFigure media={m} locale={locale} sizes={SIZES[layout]} captionAbove={captionAbove} />
          </Reveal>
        ))}
      </SwipeScroller>
    );
  }

  if (layout === "strip") return <Strip items={shown} locale={locale} />;

  const paired = layout === "two" && endsInWindowAndPhone(shown);
  const cols = row ? row.grid : paired ? "sm:grid-cols-[2fr_1fr]" : layout === "two" ? "sm:grid-cols-2" : "";
  const staged = isStaged(shown);
  const grid = (
    <div className={`grid ${staged ? "items-center gap-5 sm:gap-6 lg:gap-8" : "gap-[var(--gutter)]"} ${cols}`}>
      {shown.map((m, i) => (
        // min-w-0: a panning image must scroll in its own box instead of widening the column
        <Reveal key={m.src ?? m.slot ?? `${i}`} delay={i * ITEM_STAGGER} y={ITEM_RISE} className={`min-w-0 ${paired && i < shown.length - 2 ? "sm:col-span-full" : ""}`}>
          <MediaFigure media={m} locale={locale} sizes={SIZES[layout]} captionAbove={captionAbove} onStage={staged} />
        </Reveal>
      ))}
    </div>
  );
  return staged ? <Stage>{grid}</Stage> : grid;
}

/**
 * One page at several breakpoints, edge to edge in the container with nothing behind it: each image is as wide as its
 * proportions ask, so all stand at one height. On phones the first (the widest) takes a row of its own.
 */
function Strip({ items, locale }: { items: Media[]; locale: Locale }) {
  return (
    <div className="flex flex-wrap gap-x-3 gap-y-6 sm:flex-nowrap sm:gap-x-5 lg:gap-x-8">
      {items.map((m, i) => (
        <div
          key={m.src ?? m.slot ?? `${i}`}
          className="min-w-0 flex-[var(--share)_1_0] max-sm:first:basis-full"
          // times ten: a row whose shares add up to less than 1 would not fill its width
          style={{ "--share": ratioOf(m.ratio) * 10 } as CSSProperties}
        >
          <Reveal delay={i * ITEM_STAGGER} y={ITEM_RISE}>
            <MediaFigure media={m} locale={locale} sizes={SIZES.strip} />
          </Reveal>
        </div>
      ))}
    </div>
  );
}

interface VersionsProps {
  items: Version[];
  locale: Locale;
  /** each version in its own card: image first, then the label and the note */
  boxed?: boolean;
}

/** Before/after or v1 → v2 → final, side by side. */
export function Versions({ items, locale, boxed }: VersionsProps) {
  const shown = items.filter((v) => hasMedia(v.media));
  if (!shown.length) return null;
  const sizes = shown.length > 2 ? SIZES.three : SIZES.two;
  return (
    <ol className={`grid gap-[var(--gutter)] ${shown.length > 2 ? "md:grid-cols-3" : "md:grid-cols-2"}`}>
      {shown.map((v, i) => {
        const final = i === shown.length - 1;
        if (boxed) {
          return (
            <Reveal as="li" key={i} delay={i * VERSION_STAGGER} className="on-surface flex flex-col gap-3.5 rounded-[20px] p-4 ring-1 ring-inset ring-line-ink sm:p-5">
              <MediaFigure media={v.media} locale={locale} sizes={sizes} />
              <span className={`w-fit rounded-full px-3 py-1 text-xs font-semibold ${final ? "bg-solid text-on-solid" : "bg-[var(--card-inset,var(--color-inset))] text-fg"}`}>{v.label[locale]}</span>
              {v.note && <p className="text-[0.9375rem] leading-relaxed">{v.note[locale]}</p>}
            </Reveal>
          );
        }
        return (
          <Reveal as="li" key={i} delay={i * VERSION_STAGGER} className="flex flex-col gap-3">
            <span className={`w-fit rounded-full px-3 py-1 text-xs font-semibold ${final ? "bg-solid text-on-solid" : "bg-surface text-fg"}`}>{v.label[locale]}</span>
            <MediaFigure media={v.media} locale={locale} sizes={sizes} />
            {v.note && <p className="text-[0.9375rem] leading-relaxed">{v.note[locale]}</p>}
          </Reveal>
        );
      })}
    </ol>
  );
}
