import { OpticalText } from "@/components/ui/optical-text";
import Image from "next/image";
import { coverImages, type Motif, type Project } from "@/lib/work-types";
import { isDarkHex } from "@/lib/color";
import type { Locale } from "@/lib/i18n/config";
import { LockOverlay } from "@/components/work/lock-overlay";
import { RoadmapMotif } from "@/components/work/roadmap-motif";

interface ProjectCoverProps {
  /** A project or a project card: the cover needs the title and the cover settings, nothing else. */
  project: Pick<Project, "title" | "cover">;
  locale: Locale;
  size?: "card" | "hero";
  priority?: boolean;
  className?: string;
  /** true when the cover sits inside a link that already names the project */
  decorative?: boolean;
  /** draw the project name on a typographic cover (off when a page h1 already shows it) */
  showTitle?: boolean;
  /**
   * The cover is the wide 21:9 one from the `md` breakpoint up (the featured card that opens the work
   * list) and 4:3 below it: the lockup is sized for that shape, and a motif with a wide composition draws it.
   */
  wide?: boolean;
  /**
   * The case study is locked for this visitor: the cover is drawn under a dark, blurred veil with a lock
   * in the middle (components/work/lock-overlay.tsx). A title drawn on the cover cannot be read then,
   * so show it beside the cover.
   */
  locked?: boolean;
}

/** The standard card is half the grid from 768px; the featured one and a hero span the container. */
const CARD_SIZES = "(min-width: 768px) 50vw, 100vw";
const FULL_SIZES = "(min-width: 1280px) 1240px, 100vw";

/** A cover render is a portrait object beside the title: about a fifth of the viewport in the two-column grid, under half on phones. */
const ART_SIZES = "(min-width: 640px) 22vw, 45vw";

/* A cover with a subtitle sets the title as a lockup: large, with the descriptor under it, set to
   about the title's own width. The sizes follow the cover's width (cqw), so the lockup keeps its
   proportions on every card; the two clamps share one ratio, so the lines stay the same width.
   The floors only bite on covers narrower than 290px, where they keep the descriptor readable
   and the title still clear of the roadmap's path. */
const LOCKUP_PAD = "px-[4.85cqw] pb-[4.7cqw]";
const LOCKUP_TITLE = "text-[clamp(2.625rem,14.5cqw,7.5rem)]";
const LOCKUP_SUBTITLE = "mt-[2.6cqw] text-[clamp(0.792rem,4.375cqw,2.2625rem)] font-medium leading-[1.2] tracking-[-0.01em]";
/* On the wide cover the lockup keeps its size against the cover's height, as in the Figma cover
   (1400×600 beside 800×600), so against the width every value above is 800/1400 of itself. */
const LOCKUP_PAD_WIDE = "md:px-[2.77cqw] md:pb-[2.69cqw]";
const LOCKUP_TITLE_WIDE = "md:text-[length:8.286cqw]";
const LOCKUP_SUBTITLE_WIDE = "md:mt-[1.486cqw] md:text-[length:2.5cqw]";

/**
 * Project cover. Uses the real screen when `cover.src` is set; until then
 * draws a typographic cover with a motif taken from the product's domain,
 * or with a device render (`cover.art`) in the motif's place.
 */
export function ProjectCover({
  project,
  locale,
  size = "card",
  priority = false,
  className = "",
  decorative = false,
  showTitle = true,
  wide = false,
  locked = false,
}: ProjectCoverProps) {
  const { cover } = project;
  const hero = size === "hero";
  // dark covers flip the floating header to its light style while it passes over them; so does the veil of a locked one
  const surface = locked || isDarkHex(cover.field) ? "dark" : undefined;
  const veil = locked ? <LockOverlay size={hero ? "hero" : "card"} /> : null;
  const images = coverImages(cover, wide);

  if (images.standard) {
    const alt = decorative ? "" : (cover.alt?.[locale] ?? project.title[locale]);
    const sizes = hero || wide ? FULL_SIZES : CARD_SIZES;
    return (
      <div className={`relative overflow-hidden ${className}`} style={{ background: cover.field }} data-surface={surface}>
        {/* with a wide image set, the 4:3 one serves the 4:3 shape below md and the wide one takes over from md up */}
        <Image src={images.standard} alt={alt} fill priority={priority} sizes={sizes} className={images.wide ? "object-cover md:hidden" : "object-cover"} />
        {images.wide && <Image src={images.wide} alt={alt} fill priority={priority} sizes={sizes} className="object-cover max-md:hidden" />}
        {veil}
      </div>
    );
  }

  return (
    <div
      {...(decorative ? { "aria-hidden": true } : { role: "img", "aria-label": project.title[locale] })}
      className={`grain @container relative isolate overflow-hidden ${className}`}
      style={{ background: cover.field, color: cover.ink }}
      data-surface={surface}
    >
      {cover.art ? (
        // a device render stands in for the motif; shown whole, never cropped by the card
        <div aria-hidden className="absolute bottom-[7%] right-[7%] top-[7%]" style={{ aspectRatio: cover.art.ratio }}>
          <Image src={cover.art.src} alt="" fill priority={priority} sizes={ART_SIZES} className="object-contain" />
        </div>
      ) : (
        <div aria-hidden className="absolute inset-0">
          <MotifArt motif={cover.motif} field={cover.field} wide={wide} />
        </div>
      )}
      {showTitle && cover.subtitle && (
        <div aria-hidden className={`absolute inset-x-0 bottom-0 flex flex-col ${hero ? "p-6 sm:p-10" : LOCKUP_PAD} ${wide ? LOCKUP_PAD_WIDE : ""}`}>
          <span className={`display font-semibold ${hero ? "text-[clamp(2.5rem,8vw,7rem)]" : LOCKUP_TITLE} ${wide ? LOCKUP_TITLE_WIDE : ""}`}><OpticalText text={project.title[locale]} /></span>
          <span className={`${LOCKUP_SUBTITLE} ${wide ? LOCKUP_SUBTITLE_WIDE : ""}`}>{cover.subtitle[locale]}</span>
        </div>
      )}
      {showTitle && !cover.subtitle && (
      <div
        aria-hidden
        className={`absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 ${hero ? "p-6 sm:p-10" : "p-5 sm:p-6"}`}
      >
        <span
          className={`display font-semibold ${
            hero ? "text-[clamp(2.5rem,8vw,7rem)]" : "text-[clamp(1.9rem,4.2vw,3.25rem)]"
          }`}
        >
          <OpticalText text={project.title[locale]} />
        </span>
      </div>
      )}
      {veil}
    </div>
  );
}

function MotifArt({ motif, field, wide }: { motif: Motif; field: string; wide: boolean }) {
  const common = {
    viewBox: "0 0 400 300",
    className: "absolute right-[6%] top-[10%] h-[62%] w-auto opacity-90",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 2,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
  };

  switch (motif) {
    case "booking":
      return (
        <svg {...common}>
          {Array.from({ length: 20 }).map((_, i) => {
            const x = 40 + (i % 5) * 66;
            const y = 30 + Math.floor(i / 5) * 62;
            const picked = i === 12;
            return (
              <rect
                key={i}
                x={x}
                y={y}
                width="52"
                height="44"
                rx="10"
                fill={picked ? "currentColor" : "none"}
                opacity={picked ? 1 : i % 3 === 0 ? 0.25 : 0.55}
              />
            );
          })}
          <path d="M187 155l9 9 18-20" stroke={field} strokeWidth="4" />
        </svg>
      );
    case "growth":
      return (
        <svg {...common}>
          <path d="M30 260h70v-50h70v-60h70v-40h70V40" strokeWidth="6" />
          <circle cx="310" cy="40" r="14" fill="currentColor" />
          <path d="M30 280h340" opacity="0.35" />
        </svg>
      );
    case "orbit":
      return (
        <svg {...common}>
          {[40, 80, 120].map((r) => (
            <circle key={r} cx="200" cy="150" r={r} opacity={0.25 + r / 300} />
          ))}
          <circle cx="200" cy="150" r="18" fill="currentColor" />
          <circle cx="280" cy="150" r="9" fill="currentColor" />
          <circle cx="115" cy="80" r="11" fill="currentColor" />
          <circle cx="250" cy="262" r="7" fill="currentColor" />
          <circle cx="160" cy="185" r="6" fill="currentColor" />
        </svg>
      );
    case "ticket":
      return (
        <svg {...common}>
          <path d="M40 60h320v60a30 30 0 0 0 0 60v60H40v-60a30 30 0 0 0 0-60z" strokeWidth="3" />
          <path d="M250 66v168" strokeDasharray="6 10" opacity="0.6" />
          {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
            <rect key={i} x={70 + i * 18} y="190" width={i % 3 === 0 ? 10 : 5} height="28" fill="currentColor" stroke="none" />
          ))}
          <path d="M70 100h120M70 130h80" strokeWidth="6" opacity="0.8" />
        </svg>
      );
    case "route":
      return (
        <svg {...common}>
          <path d="M50 250C120 240 90 150 170 140s110 40 150-30 10-60 40-70" strokeWidth="4" strokeDasharray="2 12" />
          <circle cx="50" cy="250" r="12" fill="currentColor" />
          <path d="M360 40c0-14-11-24-24-24s-24 10-24 24c0 20 24 44 24 44s24-24 24-44z" fill="currentColor" stroke="none" />
          <circle cx="170" cy="140" r="7" fill="currentColor" />
        </svg>
      );
    case "roadmap":
      return <RoadmapMotif field={field} wide={wide} />;
    case "timeline":
      return (
        <svg {...common}>
          {[
            [40, 200],
            [110, 160],
            [70, 240],
            [180, 120],
            [140, 200],
          ].map(([x, w], i) => (
            <rect
              key={i}
              x={x}
              y={40 + i * 46}
              width={w}
              height="26"
              rx="13"
              fill="currentColor"
              stroke="none"
              opacity={i === 3 ? 1 : 0.35}
            />
          ))}
        </svg>
      );
  }
}
