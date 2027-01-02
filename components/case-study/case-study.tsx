import { opticalFigureMargin } from "@/lib/optical-margin";
import { OpticalText } from "@/components/ui/optical-text";
import Link from "next/link";
import type { CSSProperties } from "react";
import { INDUSTRY_LABEL, type Project } from "@/lib/work-types";
import type { L, Locale } from "@/lib/i18n/config";
import type { ProjectCard, SiteIdentity } from "@/lib/site-content/types";
import { getDict } from "@/lib/i18n/dictionary";
import { WIDE_BLOCKS, type Section } from "@/lib/case-study/types";
import { imageRuns, isSectionVisible, soleImage, steppedClip, visibleBlocks } from "@/lib/case-study/visibility";
import { CHAPTER_LABEL, SECTION_META, chapterId, groupByChapter, sectionId, type ChapterGroup } from "@/lib/case-study/sections";
import { Pill } from "@/components/ui/pill";
import { GridLines } from "@/components/ui/grid-lines";
import { ProjectCover } from "@/components/work/project-cover";
import { H, level, type HeadingLevel } from "@/components/case-study/heading";
import { BlockView } from "@/components/case-study/blocks";
import { ClipSteps, FullImage } from "@/components/case-study/media";
import { ChapterNav } from "@/components/case-study/chapter-nav";
import { BandsCaseStudy } from "@/components/case-study/bands";
import { MoreWork } from "@/components/case-study/more-work";

/** Minimum number of chapters before the sticky chapter bar is worth showing. */
const MIN_CHAPTERS_FOR_NAV = 3;

export interface CaseStudyProps {
  project: Project;
  locale: Locale;
  /** 1 on the case-study page, 2 inside the sheet (the home page owns the h1) */
  headingLevel: 1 | 2;
  variant: "page" | "sheet";
  /** where the chapter bar sticks, in px from the top of the scroll area (chapter layout only) */
  stickTop: number;
  /** sheet only: switch project in place instead of navigating */
  onNavigate?: (slug: string) => void;
  /** the projects before and after this one, the cards that close the case study (none past either end of the list); `locked` is as this visitor sees it */
  previous?: ProjectCard;
  next?: ProjectCard;
  /** the site identity (published settings): the "ask about this project" link writes to its email */
  site: Pick<SiteIdentity, "email">;
  isTemplate?: boolean;
}

/**
 * Case-study template, used by the bottom sheet on the home page and by the
 * standalone, indexable /<locale>/work/<slug> page. A project picks one of two
 * layouts: "chapters" (default, below) or "bands" (components/case-study/bands.tsx).
 */
export function CaseStudy(props: CaseStudyProps) {
  const { project: p, locale, headingLevel, variant, onNavigate, previous, next, site } = props;
  if (p.layout === "bands") {
    return <BandsCaseStudy project={p} locale={locale} headingLevel={headingLevel} variant={variant} onNavigate={onNavigate} previous={previous} next={next} site={site} />;
  }
  return <ChaptersCaseStudy {...props} />;
}

/**
 * Chapter layout: renders whichever of the 25 section types a project provides,
 * grouped into chapters (Overview → Problem → Discovery → Approach → Solution →
 * Impact → Reflection).
 */
function ChaptersCaseStudy({ project: p, locale, headingLevel, variant, stickTop, onNavigate, previous, next, site, isTemplate = false }: CaseStudyProps) {
  const t = getDict(locale).cs;
  const page = variant === "page";
  const groups = groupByChapter(p.sections.filter(isSectionVisible));
  const navChapters = groups.map((g) => ({ id: chapterId(g.chapter), label: CHAPTER_LABEL[g.chapter][locale] }));

  return (
    <article className={page ? "flex flex-col" : "mx-auto max-w-[1240px] pb-[var(--frame)]"}>
      <CaseHero project={p} locale={locale} headingLevel={headingLevel} variant={variant} />

      <div className={page ? "contain flex flex-col" : ""}>
        {isTemplate && <p className="frame mt-6 text-sm font-medium text-accent">{t.template}</p>}

        <div className={page ? "frame mt-[var(--frame)]" : "frame"}>
          <ProjectCover
            project={p}
            locale={locale}
            size="hero"
            priority={page}
            showTitle={false}
            className="aspect-[4/3] w-full rounded-shot sm:rounded-[22px] md:aspect-[16/7]"
          />
        </div>

        {/* direct child of the tall column: a wrapper would give the sticky bar no room to travel */}
        {groups.length >= MIN_CHAPTERS_FOR_NAV && <ChapterNav chapters={navChapters} label={t.contents} stickTop={stickTop} />}

        {groups.map((g) => (
          <Chapter key={g.chapter} group={g} total={groups.length} project={p} locale={locale} base={headingLevel} />
        ))}

        <div className="frame flex flex-wrap items-center gap-3 pb-12 pt-14">
          {/* no email in the settings: no button, rather than a link to nowhere */}
          {site.email !== "" && (
            <Pill tone="dark" href={`mailto:${site.email}?subject=${encodeURIComponent(p.title[locale])}`}>
              {t.ask}
            </Pill>
          )}
          {page && (
            <Pill tone="outline" href={`/${locale}#contact`}>
              {t.contact}
            </Pill>
          )}
        </div>

        <MoreWork locale={locale} onNavigate={onNavigate} previous={previous} next={next} />
      </div>
    </article>
  );
}

/* ---------- hero ---------- */

interface HeroProps {
  /** a project, or a project card (the locked page has nothing more than the card) */
  project: Pick<Project, "title" | "company" | "summary" | "industry"> & { period?: L };
  locale: Locale;
  headingLevel: HeadingLevel;
  variant: "page" | "sheet";
}

/** The heading of a case study: breadcrumb (page), industry, company, title and the one-sentence summary. */
export function CaseHero({ project: p, locale, headingLevel, variant }: HeroProps) {
  const t = getDict(locale).cs;
  const page = variant === "page";

  const meta = (
    <p className={`flex flex-wrap items-center gap-x-4 gap-y-2 text-sm ${page ? "text-white/70" : "text-fog-ink"}`}>
      <span className={`rounded-full px-3 py-1 font-medium ${page ? "bg-accent text-accent-ink" : "bg-solid text-on-solid"}`}>{INDUSTRY_LABEL[p.industry][locale]}</span>
      <span>{t.caseStudy}</span>
      <span>{p.company}</span>
      {p.period && <span className="tabular">{p.period[locale]}</span>}
    </p>
  );

  if (!page) {
    return (
      <header className="frame pb-10 pt-8 sm:pt-12">
        {meta}
        <H level={headingLevel} id="sheet-title" className="display mt-5 text-[clamp(2.5rem,8vw,6.5rem)] font-semibold">
          <OpticalText text={p.title[locale]} />
        </H>
        <p className="mt-5 max-w-2xl text-sublead">{p.summary[locale]}</p>
      </header>
    );
  }

  return (
    <header data-surface="dark" className="panel grain contain relative isolate overflow-hidden bg-panel pb-10 pt-8 text-white frame sm:pb-14 sm:pt-10">
      <GridLines />
      <nav aria-label={t.breadcrumb}>
        <ol className="flex flex-wrap items-center gap-2 text-sm text-white/60">
          <li>
            <Link href={`/${locale}`} className="transition-colors hover:text-white -my-1.5 inline-block py-1.5">
              {t.home}
            </Link>
          </li>
          <li aria-hidden>/</li>
          <li>
            <Link href={`/${locale}#work`} className="transition-colors hover:text-white -my-1.5 inline-block py-1.5">
              {t.work}
            </Link>
          </li>
          <li aria-hidden>/</li>
          <li aria-current="page" className="text-white">
            {p.title[locale]}
          </li>
        </ol>
      </nav>
      <div className="mt-16 sm:mt-24">{meta}</div>
      <H level={headingLevel} className="display mt-5 text-[clamp(2.75rem,9vw,8rem)] font-semibold">
        <OpticalText text={p.title[locale]} />
        <span className="text-accent">.</span>
      </H>
      <p className="mt-6 max-w-2xl text-sublead text-white/85">{p.summary[locale]}</p>
    </header>
  );
}

/* ---------- chapters & sections ---------- */

interface ChapterProps {
  group: ChapterGroup;
  /** number of chapters this case study shows, for the "/06" counter */
  total: number;
  project: Project;
  locale: Locale;
  base: number;
}

const pad2 = (n: number) => String(n).padStart(2, "0");

function Chapter({ group, total, project: p, locale, base }: ChapterProps) {
  const id = chapterId(group.chapter);
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="pt-16 sm:pt-24">
      {/* chapter opener: a large accent number with the running total, the title underneath */}
      <div className="frame">
        <div className="border-t border-line-ink pt-6 sm:pt-8">
          <p aria-hidden className="display flex items-start gap-1.5 font-semibold tabular">
            <span className="text-[clamp(3.75rem,2.2rem+6.5vw,7.5rem)] leading-[0.8] text-accent" style={opticalFigureMargin(pad2(group.index))}>{pad2(group.index)}</span>
            <span className="text-[clamp(1rem,0.85rem+0.5vw,1.375rem)] leading-none tracking-[-0.02em] text-fog-ink">/{pad2(total)}</span>
          </p>
          <H level={level(base, 1)} id={`${id}-title`} className="display mt-4 text-[clamp(2.5rem,1.5rem+3.8vw,4.75rem)] font-semibold sm:mt-5">
            <OpticalText text={CHAPTER_LABEL[group.chapter][locale]} />
          </H>
        </div>
      </div>

      {group.chapter === "overview" && <Glance project={p} locale={locale} />}

      {imageRuns(group.sections).map((run) =>
        soleImage(run[0]) ? (
          <ImageStack key={anchorOf(run[0])} sections={run} locale={locale} />
        ) : (
          <SectionView key={anchorOf(run[0])} section={run[0]} locale={locale} base={base} />
        ),
      )}
    </section>
  );
}

/** A section's anchor: a type used more than once carries its own id. */
const anchorOf = (s: Section) => (s.id ? `cs-${s.id}` : sectionId(s.type));

/** Single-image sections that follow one another: one rounded picture, the images touching. */
function ImageStack({ sections, locale }: { sections: Section[]; locale: Locale }) {
  return (
    <div className="frame mt-10 sm:mt-14">
      <div className="overflow-clip rounded-shot sm:rounded-[22px]">
        {sections.map((s) => {
          const image = soleImage(s);
          return (
            image && (
              <section key={anchorOf(s)} id={anchorOf(s)}>
                <FullImage media={image} locale={locale} />
              </section>
            )
          );
        })}
      </div>
    </div>
  );
}

/** The steps over a wide clip take the project's accent in the bands layout; here the site's own. */
const CLIP_ACCENT = { "--case-accent": "var(--color-accent)", "--case-accent-ink": "var(--color-accent-ink)", "--case-accent-lift": "var(--color-accent)" } as CSSProperties;

function SectionView({ section: s, locale, base }: { section: Section; locale: Locale; base: number }) {
  const id = anchorOf(s);
  const defaultTitle = SECTION_META[s.type].title[locale];
  const blocks = visibleBlocks(s.blocks);
  const clip = steppedClip(blocks);

  if (clip) {
    const head = (
      <div className="flex flex-col gap-4">
        {s.title && <p className="text-sm text-fog-ink">{defaultTitle}</p>}
        <H level={level(base, 2)} id={`${id}-title`} className="max-w-[24ch] text-[clamp(1.35rem,1.1rem+0.8vw,1.75rem)] font-semibold leading-tight tracking-[-0.02em]">
          {s.title?.[locale] ?? defaultTitle}
        </H>
        {s.lead && <p className="max-w-[60ch] text-[clamp(1.0625rem,0.95rem+0.6vw,1.5rem)] font-medium leading-snug tracking-[-0.015em]">{s.lead[locale]}</p>}
      </div>
    );
    return (
      <section id={id} aria-labelledby={`${id}-title`} className="frame mt-10 sm:mt-14" style={CLIP_ACCENT}>
        <ClipSteps media={clip} head={head} locale={locale} />
      </section>
    );
  }

  return (
    <section id={id} aria-labelledby={`${id}-title`} className="frame mt-10 grid grid-cols-1 gap-x-[var(--gutter)] gap-y-6 sm:mt-14 lg:grid-cols-12">
      <div className="lg:col-span-4">
        {s.title && <p className="mb-2 text-sm text-fog-ink">{defaultTitle}</p>}
        <H level={level(base, 2)} id={`${id}-title`} className="max-w-[18ch] text-[clamp(1.35rem,1.1rem+0.8vw,1.75rem)] font-semibold leading-tight tracking-[-0.02em]">
          {s.title?.[locale] ?? defaultTitle}
        </H>
      </div>

      {s.lead && (
        <p className="text-[clamp(1.0625rem,0.95rem+0.6vw,1.5rem)] font-medium leading-snug tracking-[-0.015em] lg:col-span-8 lg:col-start-5">{s.lead[locale]}</p>
      )}

      {blocks.map((b, i) => (
        // min-w-0 + the fixed column above: wide content (sliders, tables) scrolls instead of stretching the grid
        <div key={i} className={`min-w-0 ${WIDE_BLOCKS.has(b.kind) ? "lg:col-span-12" : "lg:col-span-8 lg:col-start-5"}`}>
          <BlockView block={b} locale={locale} itemLevel={level(base, 3)} />
        </div>
      ))}
    </section>
  );
}

/** The quick scan: who/when/what on the left, challenge → approach → outcome on the right. */
function Glance({ project: p, locale }: { project: Project; locale: Locale }) {
  const t = getDict(locale).cs;
  const cells: { label: string; text: string; strong?: boolean }[] = [
    { label: t.glance.challenge, text: p.glance.challenge[locale] },
    { label: t.glance.approach, text: p.glance.approach[locale] },
    { label: t.glance.outcome, text: p.glance.outcome[locale], strong: true },
  ];

  return (
    <div className="frame mt-8 grid gap-x-[var(--gutter)] gap-y-8 lg:grid-cols-12">
      <dl className="grid h-fit grid-cols-2 gap-x-[var(--gutter)] gap-y-5 lg:col-span-4">
        <Meta title={t.meta.role} value={p.role[locale]} />
        {p.team && <Meta title={t.meta.team} value={p.team[locale]} />}
        <Meta title={t.meta.company} value={p.company} />
        {p.period && <Meta title={t.meta.timeline} value={p.period[locale]} />}
        <Meta title={t.meta.platforms} value={p.platforms[locale].join(" · ")} />
      </dl>
      <div className="lg:col-span-8">
        <dl className="grid gap-[var(--gutter)] md:grid-cols-3">
          {cells.map((c) => (
            <div key={c.label} data-surface={c.strong ? "dark" : undefined} className={`flex flex-col gap-3 rounded-[20px] p-5 sm:p-6 ${c.strong ? "bg-panel text-white" : "bg-surface"}`}>
              <dt className={`flex items-center gap-2 text-sm ${c.strong ? "text-white/65" : "text-fog-ink"}`}>
                <span aria-hidden className={`h-1.5 w-1.5 rounded-full ${c.strong ? "bg-accent" : "bg-fg/25"}`} />
                {c.label}
              </dt>
              <dd className="text-[0.9375rem] sm:text-[1.0625rem] font-medium leading-snug">{c.text}</dd>
            </div>
          ))}
        </dl>
        {p.note && <p className="mt-4 text-sm text-fog-ink">{p.note[locale]}</p>}
      </div>
    </div>
  );
}

function Meta({ title, value }: { title: string; value: string }) {
  return (
    <div>
      <dt className="text-sm text-fog-ink">{title}</dt>
      <dd className="mt-1.5 font-medium leading-snug">{value}</dd>
    </div>
  );
}
