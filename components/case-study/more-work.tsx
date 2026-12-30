import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { workHref } from "@/lib/site";
import { contrastRatio, isDarkHex } from "@/lib/color";
import type { Locale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dictionary";
import type { ProjectCard } from "@/lib/site-content/types";
import { IconArrowLeft, IconArrowRight } from "@/components/ui/icons";
import { IconLock } from "@/components/work/lock-overlay";

/** WCAG AA for small text */
const LABEL_MIN_CONTRAST = 4.5;
/** the label is faded to 70% only where it keeps 4.5:1 after that */
const FADED_MIN_CONTRAST = 7;

interface MoreWorkProps {
  locale: Locale;
  /** sheet only: switch project in place instead of navigating */
  onNavigate?: (slug: string) => void;
  /** the project before the one being read; none on the first project */
  previous?: ProjectCard;
  /** the project after the one being read; none on the last project */
  next?: ProjectCard;
}

type Direction = "previous" | "next";

/**
 * The end of a case study: the previous project on the left and the next one on the right (on phones too),
 * each in its cover colour, with no summary. The first and the last project get a single, full-width card; a lone project gets none.
 * These cards have no cover to veil, so a locked one carries a white "Locked" tag with the lock beside its label.
 */
export function MoreWork({ locale, onNavigate, previous, next }: MoreWorkProps) {
  const t = getDict(locale).cs;
  const entries = [
    ...(previous ? [{ card: previous, direction: "previous" as const }] : []),
    ...(next ? [{ card: next, direction: "next" as const }] : []),
  ];
  if (entries.length === 0) return null;

  return (
    <nav aria-label={t.related} className={`mx-[var(--frame)] grid w-[calc(100%-2*var(--frame))] gap-[var(--frame)] ${entries.length === 2 ? "grid-cols-2" : ""}`}>
      {entries.map(({ card, direction }) => (
        <NeighbourCard key={card.slug} card={card} direction={direction} locale={locale} onNavigate={onNavigate} />
      ))}
    </nav>
  );
}

interface NeighbourCardProps {
  card: ProjectCard;
  direction: Direction;
  locale: Locale;
  onNavigate?: (slug: string) => void;
}

function NeighbourCard({ card, direction, locale, onNavigate }: NeighbourCardProps) {
  const dict = getDict(locale);
  const isNext = direction === "next";
  const Arrow = isNext ? IconArrowRight : IconArrowLeft;
  const align = isNext ? "items-end text-right" : "items-start text-left";
  const nudge = isNext ? "group-hover:translate-x-1.5" : "group-hover:-translate-x-1.5";
  // The card's colours come from the project's cover. Where they are too close for small text (white on a
  // mid blue reads 4.0:1), the label sits on a shade of the card that gives it 4.5:1, and the name is set
  // bold, so at its phone size (20px) it counts as large text (3:1).
  const ratio = contrastRatio(card.cover.ink, card.cover.field) ?? 21;
  const lowContrast = ratio < LABEL_MIN_CONTRAST;
  const labelClass = lowContrast
    ? `rounded-full px-2.5 py-1 ${isDarkHex(card.cover.ink) ? "bg-white/45" : "bg-black/25"}`
    : ratio < FADED_MIN_CONTRAST
      ? ""
      : "opacity-70";

  return (
    <ProjectSwitch
      slug={card.slug}
      locale={locale}
      onNavigate={onNavigate}
      className={`group flex min-w-0 flex-col gap-3 rounded-[22px] px-4 pb-6 pt-5 sm:gap-5 sm:px-10 sm:pb-10 sm:pt-8 ${align}`}
      style={{ background: card.cover.field, color: card.cover.ink }}
      dark={isDarkHex(card.cover.field)}
    >
      <span className={`flex flex-wrap items-center gap-2 text-xs sm:gap-3 sm:text-sm ${isNext ? "flex-row-reverse" : ""}`}>
        <span className={labelClass}>{isNext ? dict.cs.nextCase : dict.cs.previousCase}</span>
        {card.locked && (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white py-1.5 pl-2.5 pr-3 text-xs font-semibold text-ink">
            <IconLock className="h-3.5 w-3.5" />
            {dict.lock.locked}
          </span>
        )}
      </span>
      <span className={`display flex items-center gap-[0.12em] text-[clamp(1.25rem,5vw,4.5rem)] ${lowContrast ? "font-bold" : "font-semibold"} leading-none ${isNext ? "flex-row-reverse" : ""}`}>
        <Arrow aria-hidden className={`h-[1.05em] w-[1.05em] shrink-0 transition-transform duration-300 ${nudge}`} />
        {card.title[locale]}
      </span>
      {card.locked && <span className="sr-only">{dict.lock.cardHint}</span>}
    </ProjectSwitch>
  );
}

interface SwitchProps {
  slug: string;
  locale: Locale;
  onNavigate?: (slug: string) => void;
  className?: string;
  style?: CSSProperties;
  /** marks the link as a dark surface for the header colour switch */
  dark?: boolean;
  children: ReactNode;
}

/** Inside the sheet: swap the project in place (a locked one asks for its password first). On a page: a real, crawlable link. */
function ProjectSwitch({ slug, locale, onNavigate, className, style, dark, children }: SwitchProps) {
  const surface = dark ? "dark" : undefined;
  if (onNavigate) {
    return (
      <button type="button" onClick={() => onNavigate(slug)} className={className} style={style} data-surface={surface}>
        {children}
      </button>
    );
  }
  return (
    <Link href={workHref(locale, slug)} className={className} style={style} data-surface={surface}>
      {children}
    </Link>
  );
}
