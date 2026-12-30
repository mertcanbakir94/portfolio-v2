"use client";

import { useEffect, useMemo, useState, type PointerEvent as ReactPointerEvent } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useReducedMotion } from "@/lib/use-reduced-motion";
import { INDUSTRY_LABEL, activeIndustries, coverShowsTitle, isActiveIndustry, type Industry } from "@/lib/work-types";
import type { Locale } from "@/lib/i18n/config";
import type { ProjectCard } from "@/lib/site-content/types";
import { EASE } from "@/lib/motion";
import { useSiteContent, useSiteDict } from "@/components/providers/site-content";
import { TextReveal } from "@/components/ui/text-reveal";
import { Reveal } from "@/components/ui/reveal";
import { ProjectCover } from "@/components/work/project-cover";
import { ProjectLink } from "@/components/work/project-link";
import { CursorBadge, useCursorBadge } from "@/components/work/cursor-badge";
import { IconLock } from "@/components/work/lock-overlay";
import { useWorkAccess } from "@/components/work/work-access";
import { IconArrowUpRight } from "@/components/ui/icons";

type Filter = Industry | "all";
const PARAM = "industry";
const CHIP_SPRING = { type: "spring" as const, stiffness: 480, damping: 36 };

export function Work({ locale }: { locale: Locale }) {
  const dict = useSiteDict(locale);
  const t = dict.work;
  const { cards } = useSiteContent();
  const access = useWorkAccess();
  const rm = useReducedMotion();
  const [filter, setFilter] = useState<Filter>("all");
  // the tag beside the cursor reads "Unlock" over a locked card; kept after the pointer leaves, so it does not change while it fades out
  const [isOverLocked, setIsOverLocked] = useState(false);
  const badge = useCursorBadge();

  const industries = useMemo(() => activeIndustries(cards), [cards]);
  /** The chips show only when a filter can narrow the list to more than one card: with a single industry, or
      one project per industry, every chip but "All" would show one card. The URL parameter is then ignored. */
  const hasFilter = industries.length > 1 && industries.some((industry) => cards.filter((card) => card.industry === industry).length > 1);

  // URL as state: ?industry=healthcare is shareable.
  useEffect(() => {
    const value = new URLSearchParams(window.location.search).get(PARAM);
    if (hasFilter && isActiveIndustry(value, industries)) setFilter(value);
  }, [hasFilter, industries]);

  const choose = (next: Filter) => {
    setFilter(next);
    const url = new URL(window.location.href);
    if (next === "all") url.searchParams.delete(PARAM);
    else url.searchParams.set(PARAM, next);
    window.history.replaceState(null, "", url);
  };

  const visible = useMemo(() => (filter === "all" ? cards : cards.filter((card) => card.industry === filter)), [cards, filter]);
  const count = (f: Filter) => (f === "all" ? cards.length : cards.filter((card) => card.industry === f).length);
  const label = (f: Filter) => (f === "all" ? t.all : INDUSTRY_LABEL[f][locale]);

  return (
    <section id="work" aria-labelledby="work-title" className="on-page text-fg contain frame">
      <div className="grid grid-cols-6 items-end gap-x-[var(--gutter)] gap-y-8 lg:grid-cols-12">
        <div id="work-title" className="col-span-6 lg:col-span-8">
          <TextReveal as="h2" text={t.title} className="display max-w-[9ch] text-display font-semibold" />
        </div>
        <Reveal as="p" className="col-span-6 text-[0.9375rem] sm:text-[1.0625rem] leading-relaxed sm:col-span-4 sm:col-start-3 sm:text-right lg:col-span-4 lg:col-start-9" delay={0.1}>
          {t.intro}
        </Reveal>
      </div>

      {/* filter: only when there is more than one industry to choose from */}
      {hasFilter && (
      <div role="group" aria-label={t.filter} className="mt-10 flex flex-wrap gap-2 sm:mt-12">
        {(["all", ...industries] as Filter[]).map((f) => {
          const on = filter === f;
          return (
            <button
              key={f}
              type="button"
              aria-pressed={on}
              onClick={() => choose(f)}
              className={`relative inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full px-4 text-sm font-medium transition-[color,transform] duration-300 active:scale-95 ${
                on ? "text-on-solid" : "bg-surface text-fg hover:bg-paper-3"
              }`}
            >
              {on && <motion.span layoutId="filter-pill" transition={rm ? { duration: 0 } : CHIP_SPRING} className="absolute inset-0 rounded-full bg-solid" />}
              <span className="relative">{label(f)}</span>
              <span className={`relative tabular text-xs ${on ? "text-on-solid/60" : "text-fog-ink"}`}>{count(f)}</span>
            </button>
          );
        })}
      </div>
      )}
      {hasFilter && (
        <p className="sr-only" aria-live="polite">
          {t.showing(visible.length, filter === "all" ? undefined : label(filter))}
        </p>
      )}

      {/* grid; a click hides the cursor tag, so it does not linger behind the sheet or the unlock dialog */}
      <ul className="mt-6 grid gap-[var(--gutter)] sm:grid-cols-2" onPointerMove={badge.onPointerMove} onClickCapture={badge.hide}>
        <AnimatePresence mode="popLayout">
          {visible.map((card, i) => {
            const feature = filter === "all" && i === 0;
            const isLocked = access.isLocked(card);
            return (
              <motion.li
                key={card.slug}
                layout={!rm}
                initial={rm ? false : { opacity: 0, y: 48, scale: 0.97 }}
                whileInView={{ opacity: 1, y: 0, scale: 1 }}
                viewport={{ once: true, margin: "-8% 0px" }}
                exit={rm ? { opacity: 0 } : { opacity: 0, scale: 0.94, transition: { duration: 0.25 } }}
                transition={{ duration: 0.7, ease: EASE, delay: (i % 2) * 0.08 }}
                className={feature ? "sm:col-span-2" : ""}
              >
                <WorkCard
                  card={card}
                  locale={locale}
                  feature={feature}
                  locked={isLocked}
                  hint={isLocked ? dict.lock.unlock : t.openCase}
                  liveLabel={t.live}
                  onEnter={(field, event) => {
                    setIsOverLocked(isLocked);
                    badge.show(field, event);
                  }}
                  onLeave={badge.hide}
                />
              </motion.li>
            );
          })}
        </AnimatePresence>
      </ul>

      {/* the tag that sits beside the cursor while it is over a project card */}
      <CursorBadge
        x={badge.x}
        y={badge.y}
        visible={badge.visible}
        tone={badge.tone}
        label={isOverLocked ? dict.lock.unlock : t.open}
        icon={isOverLocked ? <IconLock className="h-3.5 w-3.5" /> : undefined}
      />
    </section>
  );
}

interface WorkCardProps {
  card: ProjectCard;
  locale: Locale;
  feature: boolean;
  /** the visitor still has to enter this project's password */
  locked: boolean;
  /** tooltip of the round arrow: what a click does */
  hint: string;
  /** the text of the badge shown when the product is live */
  liveLabel: string;
  onEnter: (field: string, event: ReactPointerEvent) => void;
  onLeave: () => void;
}

function WorkCard({ card, locale, feature, locked, hint, liveLabel, onEnter, onLeave }: WorkCardProps) {
  // a typographic cover, or an image that carries the name, already shows the title large; under the veil of a locked card it cannot be read, so it is written out below
  const titleOnCover = !locked && coverShowsTitle(card.cover, feature);
  return (
    <ProjectLink
      slug={card.slug}
      locale={locale}
      className="group block h-full rounded-[18px] bg-surface p-1.5"
      onPointerEnter={(event) => onEnter(card.cover.field, event)}
      onPointerLeave={onLeave}
    >
      {/* the frame stays put; only the cover inside it eases in a touch on hover. The frame alone rounds the
          corners: a rounded cover would grow its own radius as it scales, and its own layer (translateZ)
          keeps Safari clipping the scaled cover to the radius instead of showing a hairline at the edge */}
      <span className="block overflow-hidden rounded-[14px] [transform:translateZ(0)]">
        <ProjectCover
          project={card}
          locale={locale}
          decorative
          wide={feature}
          locked={locked}
          className={`w-full transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] motion-safe:group-hover:scale-[1.03] ${feature ? "aspect-[4/3] md:aspect-[21/9]" : "aspect-[4/3]"}`}
        />
      </span>
      <span className="flex items-end justify-between gap-4 px-3.5 pb-2.5 pt-4">
        <span className="min-w-0">
          <span className={titleOnCover ? "sr-only" : "block text-lg font-semibold leading-tight"}>{card.title[locale]}</span>
          <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm font-medium">
            {card.platforms[locale].join(" · ")}
            {card.live && (
              <span className="inline-flex items-center gap-1.5 text-fg/75">
                <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-live" />
                {liveLabel}
              </span>
            )}
          </span>
          <span className="mt-1 block text-[0.9375rem] leading-snug text-fg/75">{card.summary[locale]}</span>
        </span>
        <span
          aria-hidden
          title={hint}
          className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-solid text-on-solid transition-[transform,background-color] duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)] group-hover:bg-accent group-hover:text-ink"
        >
          <IconArrowUpRight className="h-[18px] w-[18px]" />
        </span>
      </span>
    </ProjectLink>
  );
}
