import { opticalFigureMargin } from "@/lib/optical-margin";
import { OpticalSpace, OpticalText } from "@/components/ui/optical-text";
import { CaseImage } from "@/components/case-study/case-image";
import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { INDUSTRY_LABEL, type Person, type Project, type ProjectLink } from "@/lib/work-types";
import type { ProjectCard, SiteIdentity } from "@/lib/site-content/types";
import { contrastRatio, isDarkHex, readableOnDark } from "@/lib/color";
import type { Locale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dictionary";
import { isProductStructure, type AsideDiagram, type BandTone, type Block, type Media, type ProjectTheme, type Section } from "@/lib/case-study/types";
import { imageRuns, isSectionVisible, soleImage, steppedClip, visibleBlocks } from "@/lib/case-study/visibility";
import { CHAPTER_LABEL, SECTION_META, sectionId } from "@/lib/case-study/sections";
import { personLinkLabel, profileHref } from "@/lib/case-study/people";
import { IconArrowUpRight } from "@/components/ui/icons";
import { Pill } from "@/components/ui/pill";
import { H, level, type HeadingLevel } from "@/components/case-study/heading";
import { Reveal } from "@/components/ui/reveal";
import { TextReveal } from "@/components/ui/text-reveal";
import { Counter } from "@/components/ui/counter";
import { BlockView } from "@/components/case-study/blocks";
import { ClipSteps, FullImage } from "@/components/case-study/media";
import { MoreWork } from "@/components/case-study/more-work";
import { AppStructureDiagram } from "@/components/case-study/app-structure";
import { ProductStructureDiagram } from "@/components/case-study/product-structure";

const TAG = "inline-flex w-fit items-center rounded-full px-3 py-1 text-sm font-medium ring-1 ring-inset ring-current/25";
const BAND_TITLE = "text-balance font-semibold leading-[1.04] tracking-[-0.02em]";
const TITLE_SIZE = "max-w-[20ch] text-[clamp(1.9rem,1.25rem+2.7vw,3.6rem)]";
/** beside a block the heading has a third of the width, so it is set smaller */
const TITLE_SIZE_SPLIT = "text-[clamp(1.75rem,1.2rem+1.9vw,2.6rem)]";
/** beside a drawn diagram or a stepped clip the heading shares its column with a list: 44px at most */
const TITLE_SIZE_DIAGRAM = "text-[clamp(1.75rem,1.1rem+2vw,2.75rem)]";
/** The muted half of a two-tone heading. At heading sizes it keeps at least 3:1 on every band tone. */
const MUTED = "opacity-45";

/* Entrance motion, the same as on the home page: a heading rises word by word, then the
   lead, the chips and the content follow from below, each a beat after the one before. */
/** seconds between two words of a heading (the TextReveal default) */
const WORD_STAGGER = 0.045;
const LEAD_DELAY = 0.1;
const CHIPS_DELAY = 0.18;
const BODY_DELAY = 0.12;
/** seconds between two items of a row (stats, facts) */
const ITEM_STAGGER = 0.07;

/** Blocks that already bring their items in one by one; wrapping them again would fade the same thing twice. */
const SELF_REVEALING: ReadonlySet<Block["kind"]> = new Set<Block["kind"]>(["cards", "columns", "metrics", "decisions", "steps", "personas", "timeline", "bento", "versions", "media", "legend"]);

interface TwoToneProps {
  text: string;
  /** second half, set in the muted tone; it starts when the first half has risen */
  muted?: string;
  /** set the muted half on a line of its own */
  breakMuted?: boolean;
}

/** A heading's words rising in turn, with an optional muted second half. */
function TwoTone({ text, muted, breakMuted }: TwoToneProps) {
  return (
    <>
      <TextReveal as="span" text={text} />
      {muted && (
        <>
          {breakMuted ? <br /> : <OpticalSpace before={muted} />}
          <TextReveal as="span" text={muted} className={MUTED} delay={text.split(" ").length * WORD_STAGGER} />
        </>
      )}
    </>
  );
}

export interface BandsCaseStudyProps {
  project: Project;
  locale: Locale;
  /** 1 on the case-study page, 2 inside the sheet (the home page owns the h1) */
  headingLevel: 1 | 2;
  variant: "page" | "sheet";
  /** sheet only: switch project in place instead of navigating */
  onNavigate?: (slug: string) => void;
  /** the projects before and after this one: the cards that close the case study */
  previous?: ProjectCard;
  next?: ProjectCard;
  /** the site identity (published settings): the closing band's button writes to its email */
  site: Pick<SiteIdentity, "email">;
}

/**
 * "Bands" case-study layout: every section is a full-width panel with its own
 * background, shown in the order the project lists them. The project's theme
 * supplies two colours; the rest come from the site.
 */
export function BandsCaseStudy({ project: p, locale, headingLevel, variant, onNavigate, previous, next, site }: BandsCaseStudyProps) {
  const page = variant === "page";
  const theme = p.theme ?? fallbackTheme(p);
  const visible = p.sections.filter(isSectionVisible);
  const role = visible.find((s) => s.type === "role");
  const bands = visible.filter((s) => s !== role);

  return (
    <article className={`flex flex-col gap-[var(--frame)] ${page ? "" : "mx-auto max-w-[1240px] pb-[var(--frame)]"}`}>
      <div className={`case-bands flex flex-col gap-[var(--frame)] ${page ? "" : "px-[var(--frame)]"}`} style={themeVars(theme)}>
        <BandsHero project={p} theme={theme} locale={locale} headingLevel={headingLevel} page={page} />
        <FactsBand project={p} theme={theme} locale={locale} />
        <OverviewBand project={p} role={role} theme={theme} locale={locale} base={headingLevel} />
        {imageRuns(bands).map((run) => {
          const s = run[0];
          if (soleImage(s)) return <ImageBand key={bandId(s)} sections={run} theme={theme} locale={locale} />;
          const i = bands.indexOf(s);
          // the overview band above the first section is paper too, hence i === 0
          return <SectionBand key={bandId(s)} section={s} theme={theme} locale={locale} base={headingLevel} flush={isPaper(s) && (i === 0 || isPaper(bands[i - 1]))} />;
        })}
        <ClosingBand project={p} theme={theme} locale={locale} base={headingLevel} page={page} email={site.email} />
      </div>

      <div className={page ? "contain flex flex-col" : ""}>
        <MoreWork locale={locale} onNavigate={onNavigate} previous={previous} next={next} />
      </div>
    </article>
  );
}

/**
 * One section as its own band, outside a case study: the development-only preview of the
 * panel's section templates (app/[locale]/work/section-templates). Same band as on a project page.
 */
export function SectionBandPreview({ section, theme, locale }: { section: Section; theme: ProjectTheme; locale: Locale }) {
  return (
    <div className="case-bands flex flex-col" style={themeVars(theme)}>
      {soleImage(section) ? <ImageBand sections={[section]} theme={theme} locale={locale} /> : <SectionBand section={section} theme={theme} locale={locale} base={2} flush={false} />}
    </div>
  );
}

/* ---------- live link ---------- */

/** The project's live link, only when it is an https address (the store may hold anything a hand-edited record has). */
function liveLink(p: Project): ProjectLink | undefined {
  return p.live && /^https:\/\//.test(p.live.href) ? p.live : undefined;
}

/* ---------- theme ---------- */

function fallbackTheme(p: Project): ProjectTheme {
  return { brand: p.cover.field, brandInk: p.cover.ink, accent: "#ffffff", accentInk: "#0a0a0a" };
}

function themeVars(theme: ProjectTheme): CSSProperties {
  return {
    "--case-brand": theme.brand,
    "--case-brand-ink": theme.brandInk,
    "--case-accent": theme.accent,
    "--case-accent-ink": theme.accentInk,
    "--case-accent-lift": readableOnDark(theme.accent),
    "--case-primary": theme.primary ?? theme.accent,
    "--case-primary-ink": theme.primaryInk ?? theme.accentInk,
  } as CSSProperties;
}

interface ToneStyle {
  className: string;
  /** dark surfaces switch the floating header to its light style */
  dark: boolean;
  /** text colour of the band, for children that must not inherit a muted colour */
  ink?: string;
}

function toneStyle(tone: BandTone, theme: ProjectTheme): ToneStyle {
  if (tone === "surface") return { className: "band-surface bg-surface", dark: false };
  if (tone === "mist") return { className: "band-mist", dark: false };
  if (tone === "ink") return { className: "band-dark bg-panel text-white", dark: true, ink: "#ffffff" };
  if (tone === "brand") {
    const dark = isDarkHex(theme.brand);
    return { className: `band-brand ${dark ? "band-dark" : "band-tint"} bg-[var(--case-brand)] text-[color:var(--case-brand-ink)]`, dark, ink: theme.brandInk };
  }
  if (tone === "accent") {
    const dark = isDarkHex(theme.accent);
    return { className: `${dark ? "band-dark" : "band-tint"} band-accent bg-[var(--case-accent)] text-[color:var(--case-accent-ink)]`, dark, ink: theme.accentInk };
  }
  return { className: "", dark: false };
}

/** On the page's own background. An image that is its whole section has no padding to share, so it does not count. */
const isPaper = (s: Section) => (s.tone ?? "paper") === "paper" && !soleImage(s);

const bandId = (s: Section) => (s.id ? `cs-${s.id}` : sectionId(s.type));

/* ---------- band shell ---------- */

interface BandProps {
  tone: BandTone;
  theme: ProjectTheme;
  id?: string;
  labelledBy?: string;
  label?: string;
  /** follows a band with the same page background: no top padding, so the gap is not doubled */
  flush?: boolean;
  /** a short strip (facts), not a full section */
  compact?: boolean;
  /** less padding below, so an image that overflows its card reaches the bottom edge of the band */
  tuck?: boolean;
  children: ReactNode;
}

function Band({ tone, theme, id, labelledBy, label, flush, compact, tuck, children }: BandProps) {
  const s = toneStyle(tone, theme);
  const style = s.ink ? ({ "--band-ink": s.ink } as CSSProperties) : undefined;
  return (
    <section
      id={id}
      aria-labelledby={labelledBy}
      aria-label={label}
      data-surface={s.dark ? "dark" : undefined}
      className={`panel contain band ${flush ? "band-flush" : ""} ${compact ? "band-compact" : ""} ${tuck ? "band-tuck" : ""} ${s.className}`}
      style={style}
    >
      {children}
    </section>
  );
}

/* ---------- hero ---------- */

interface HeroProps {
  project: Project;
  theme: ProjectTheme;
  locale: Locale;
  headingLevel: HeadingLevel;
  page: boolean;
}

function BandsHero({ project: p, theme, locale, headingLevel, page }: HeroProps) {
  const t = getDict(locale).cs;
  const dark = isDarkHex(theme.brand);
  const dim = dimOn(theme);
  const art = p.heroArt?.src ? p.heroArt : undefined;
  const live = liveLink(p);

  return (
    <header
      data-surface={dark ? "dark" : undefined}
      className={`panel grain contain relative isolate ${dark ? "band-dark" : "band-tint"} bg-[var(--case-brand)] pb-10 pt-8 text-[color:var(--case-brand-ink)] sm:pb-12 sm:pt-10`}
    >
      {page && (
        <nav aria-label={t.breadcrumb}>
          <ol className="flex flex-wrap items-center gap-2 text-sm">
            <li>
              <Link href={`/${locale}`} className={`${dim("opacity-60 transition-opacity hover:opacity-100")} -my-1.5 inline-block py-1.5`}>
                {t.home}
              </Link>
            </li>
            <li aria-hidden className={dim("opacity-60")}>/</li>
            <li>
              <Link href={`/${locale}#work`} className={`${dim("opacity-60 transition-opacity hover:opacity-100")} -my-1.5 inline-block py-1.5`}>
                {t.work}
              </Link>
            </li>
            <li aria-hidden className={dim("opacity-60")}>/</li>
            <li aria-current="page">{p.title[locale]}</li>
          </ol>
        </nav>
      )}

      <div className={`grid items-center gap-x-[var(--gutter)] gap-y-10 lg:grid-cols-12 ${page ? (art ? "mt-10 sm:mt-12" : "mt-14 sm:mt-20") : "mt-4"}`}>
        <div className={`@container ${art ? "lg:col-span-6" : "lg:col-span-7"}`} style={titleFit(p.title[locale])}>
          <p className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
            <span className="rounded-full bg-[var(--case-accent)] px-3 py-1 font-medium text-[color:var(--case-accent-ink)]">{INDUSTRY_LABEL[p.industry][locale]}</span>
            <span className={dim("opacity-75")}>{t.caseStudy}</span>
          </p>
          {/* a long name is set smaller, so it and its full stop stay inside the column instead of running under the cover render */}
          <H level={headingLevel} id={page ? undefined : "sheet-title"} className="display mt-5 text-[length:min(clamp(2.75rem,9vw,8rem),calc(100cqw/var(--title-ems)))] font-semibold">
            <OpticalText text={p.title[locale]} />
            <span className="text-[color:var(--case-accent)]">.</span>
          </H>
          <p className={`mt-6 max-w-2xl text-sublead ${dim("opacity-90")}`}>{p.summary[locale]}</p>
          {live && (
            <Pill tone="primary" href={live.href} className="mt-7">
              {live.label[locale]}
            </Pill>
          )}
          {/* who did what, on what and with what: a label on the left, its value in a pill on the right */}
          <dl className="mt-8 max-w-xl divide-y divide-current/20">
            {projectFacts(p, locale).map((f) => (
              <FactRow key={f.title} fact={f} dark={dark} dim={dim("opacity-75")} locale={locale} />
            ))}
          </dl>
        </div>

        {art && <HeroArt media={art} locale={locale} priority={page} />}
      </div>
    </header>
  );
}

/** Least contrast the brand's text must have on the brand colour before some of it may be faded. */
const FADED_MIN_CONTRAST = 7;

/** Classes that fade text on the brand colour, kept only where the faded text still reads (white on a mid violet does not). */
function dimOn(theme: ProjectTheme): (classes: string) => string {
  const fades = (contrastRatio(theme.brandInk, theme.brand) ?? 21) >= FADED_MIN_CONTRAST;
  return (classes) => (fades ? classes : "");
}

/** A pill in the hero inverts it: white on a dark cover, ink on a light one. */
const heroPill = (dark: boolean) => (dark ? "bg-white text-ink" : "bg-ink text-white");

interface FactRowProps {
  fact: ProjectFact;
  /** the hero's cover colour is dark */
  dark: boolean;
  /** how far the label steps back from its value, if the cover colour allows it */
  dim: string;
  locale: Locale;
}

/** One fact of the hero: its label, its value in a pill and, for a team, the people as tags under the value. */
function FactRow({ fact: f, dark, dim, locale }: FactRowProps) {
  const people = f.people ?? [];
  const wraps = people.length > 0;
  // with people the row wraps: label and value share the first line, the tags take the next one, against the right edge
  const layout = wraps ? "flex-wrap gap-x-4 gap-y-2.5" : "gap-4";
  return (
    <div className={`flex items-center justify-between ${layout} py-3`}>
      <dt className={`text-[0.9375rem] ${dim}`}>{f.title}</dt>
      {/* a long value wraps instead of overflowing; in a wrapping row it keeps to the right even when it ends up on a line of its own */}
      {f.value && <dd className={`m-0 ${wraps ? "ml-auto " : ""}max-w-[70%] rounded-[18px] px-3.5 py-1.5 text-right text-sm font-medium leading-snug ${heroPill(dark)}`}>{f.value}</dd>}
      {people.length > 0 && (
        <dd className="m-0 basis-full">
          <ul className="flex flex-wrap justify-end gap-1.5">
            {people.map((person) => (
              <li key={person.name} className="flex">
                <PersonTag person={person} dark={dark} locale={locale} />
              </li>
            ))}
          </ul>
        </dd>
      )}
    </div>
  );
}

/* 30px high; the link mark sits 5px from the top, right and bottom of the tag, the name 14px from its left. */
const PERSON_TAG = "inline-flex h-[30px] items-center gap-2 whitespace-nowrap rounded-full py-[5px] pl-3.5 pr-[5px] text-sm font-medium leading-none";
const PERSON_MARK = "grid h-5 w-5 shrink-0 place-items-center rounded-full transition-colors duration-200";

interface PersonTagProps {
  person: Person;
  dark: boolean;
  locale: Locale;
}

/**
 * A person as a tag: the name and a small round link mark. With a profile link the tag is a link
 * that opens in a new tab; until one is added it is plain text, and the mark is only drawn.
 */
function PersonTag({ person, dark, locale }: PersonTagProps) {
  const dict = getDict(locale);
  const href = profileHref(person);
  // the mark is a tint of the project's colour on a white tag and a tint of white on an ink one; a link fills it on hover and on keyboard focus
  const mark = dark ? "bg-[color-mix(in_srgb,var(--case-brand)_16%,white)] text-[color:var(--case-brand)]" : "bg-white/15 text-white";
  const markActive = dark
    ? "group-hover:bg-[var(--case-brand)] group-hover:text-white group-focus-visible:bg-[var(--case-brand)] group-focus-visible:text-white"
    : "group-hover:bg-white group-hover:text-ink group-focus-visible:bg-white group-focus-visible:text-ink";
  const content = (
    <>
      {person.name}
      <span aria-hidden className={`${PERSON_MARK} ${mark} ${href ? markActive : ""}`}>
        <IconArrowUpRight className="h-3 w-3" />
      </span>
    </>
  );

  if (!href) return <span className={`${PERSON_TAG} ${heroPill(dark)}`}>{content}</span>;
  const label = personLinkLabel(person.name, href, { profile: dict.cs.profile, newTab: dict.footer.newTab });
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" aria-label={label} className={`group ${PERSON_TAG} ${heroPill(dark)}`}>
      {content}
    </a>
  );
}

interface HeroArtProps {
  media: Media;
  locale: Locale;
  /** on the page this is the largest image above the fold */
  priority: boolean;
}

/** Average width of a character of the display face at the hero's weight, in em (measured on "CareGarden." and "Tovivu."). */
const TITLE_CHAR_EM = 0.56;

/**
 * How many ems wide the hero title is, its closing full stop included: the heading's size is
 * capped at the column's width divided by this, so one line always fits.
 */
function titleFit(title: string): CSSProperties {
  return { "--title-ems": ((title.length + 1) * TITLE_CHAR_EM).toFixed(2) } as CSSProperties;
}

/** Largest the cover render is drawn, in px. A portrait render is narrowed so it never exceeds the height. */
const HERO_ART_MAX_W = 620;
const HERO_ART_MAX_H = 600;
/** share of the viewport width the render takes on phones (the rest is page and panel padding) */
const HERO_ART_VW = 0.92;

function heroArtMaxWidth(ratio: string): number {
  const [w, h] = ratio.split("/").map((part) => Number(part.trim()));
  if (!w || !h) return HERO_ART_MAX_W;
  return Math.min(HERO_ART_MAX_W, Math.round((HERO_ART_MAX_H * w) / h));
}

/** The cover render beside the title: a device mockup on a transparent ground, lit from behind. */
function HeroArt({ media: m, locale, priority }: HeroArtProps) {
  if (!m.src) return null;
  const maxWidth = heroArtMaxWidth(m.ratio);
  const sizes = `(min-width: ${Math.ceil(maxWidth / HERO_ART_VW)}px) ${maxWidth}px, ${HERO_ART_VW * 100}vw`;
  return (
    <div className="relative mx-auto w-full lg:col-span-6" style={{ aspectRatio: m.ratio, maxWidth }}>
      <span aria-hidden className="absolute inset-[8%] rounded-full bg-[radial-gradient(closest-side,rgba(255,255,255,0.18),transparent)]" />
      <CaseImage src={m.src} alt={m.alt[locale]} fill priority={priority} sizes={sizes} className="object-contain" />
    </div>
  );
}

/* ---------- facts: numbers and who did what ---------- */

interface BandBaseProps {
  project: Project;
  theme: ProjectTheme;
  locale: Locale;
}

interface ProjectFact {
  title: string;
  /** shown in the pill; a team given only as people has none */
  value?: string;
  /** shown as tags under the value */
  people?: Person[];
}

/** Role, scope, platforms, team and tools: the short answers a reader looks for first. Shown in the hero. */
function projectFacts(p: Project, locale: Locale): ProjectFact[] {
  const t = getDict(locale).cs;
  const team = p.team?.[locale].trim();
  const people = p.people ?? [];
  return [
    { title: t.meta.role, value: p.role[locale] },
    // the scope says more than the company name; a project without one falls back to the company
    p.scope ? { title: t.meta.scope, value: p.scope[locale] } : { title: t.meta.company, value: p.company },
    { title: t.meta.platforms, value: p.platforms[locale].join(" · ") },
    // the team in a few words, then each person by name; a project that names neither has no such row
    ...(team || people.length > 0 ? [{ title: t.meta.team, value: team, people }] : []),
    ...(p.tools?.length ? [{ title: t.meta.tools, value: p.tools.join(" · ") }] : []),
  ];
}

/** The project in numbers, right under the hero. A project without stats has no such panel. */
function FactsBand({ project: p, theme, locale }: BandBaseProps) {
  const t = getDict(locale).cs;
  const stats = p.stats ?? [];

  return (
    <>
      {stats.length > 0 && (
        <Band tone="surface" theme={theme} label={t.stats} compact>
          <dl className="grid grid-cols-2 gap-x-[var(--gutter)] gap-y-7 lg:grid-cols-4 lg:gap-x-0">
            {stats.map((s, i) => (
              // label first for assistive tech, number first for the eye; from lg a hairline separates the columns
              <Reveal key={s.label.en} delay={i * ITEM_STAGGER} className="flex flex-col-reverse gap-2 lg:border-l lg:border-line-ink lg:pl-7 lg:first:border-l-0 lg:first:pl-0">
                <dt className="text-sm text-fog-ink">{s.label[locale]}</dt>
                <dd className="m-0 text-[clamp(2.5rem,1.85rem+2.6vw,4.25rem)] font-semibold leading-[0.95] tracking-[-0.02em] tabular" style={opticalFigureMargin(s.value)}>
                  <StatValue value={s.value} />
                </dd>
              </Reveal>
            ))}
          </dl>
        </Band>
      )}
    </>
  );
}

/** "~116" → a prefix, the number to count to and a suffix; a value without one number in it has no parts. */
const STAT_PARTS = /^(\D*)(\d+)(\D*)$/;

/** A stat that counts up from zero when it scrolls into view. A value that is not a plain number is shown as it is. */
function StatValue({ value }: { value: string }) {
  const parts = STAT_PARTS.exec(value);
  if (!parts) return <>{value}</>;
  return <Counter to={Number(parts[2])} prefix={parts[1]} suffix={parts[3]} />;
}

function Fact({ title, value }: { title: string; value: string }) {
  return (
    <div>
      <dt className="text-sm text-fog-ink">{title}</dt>
      <dd className="m-0 mt-1.5 font-medium leading-snug">{value}</dd>
    </div>
  );
}

/* ---------- overview ---------- */

interface OverviewProps extends BandBaseProps {
  /** the project's "role" section, shown here instead of as its own band */
  role?: Section;
  base: number;
}

function OverviewBand({ project: p, role, theme, locale, base }: OverviewProps) {
  const t = getDict(locale).cs;
  const id = "cs-overview";
  const roleBlocks = visibleBlocks(role?.blocks);
  // an overview edited in the panel may have no statement in this language yet: the band then falls back to the glance
  const o = p.overview?.statement[locale]?.trim() ? p.overview : undefined;

  if (o) {
    return (
      <Band tone="paper" theme={theme} id={id} labelledBy={`${id}-title`}>
        <div className={`grid items-center gap-x-[var(--gutter)] gap-y-10 ${o.media?.src ? "lg:grid-cols-2" : ""}`}>
          <div className="flex flex-col items-start gap-6">
            <H level={level(base, 1)} id={`${id}-title`} className={TAG}>
              {CHAPTER_LABEL.overview[locale]}
            </H>
            <p className="max-w-[24ch] text-[clamp(1.6rem,1.1rem+1.9vw,2.75rem)] font-semibold leading-[1.1] tracking-[-0.02em]">
              <TwoTone text={o.statement[locale]} muted={o.statementMuted?.[locale]} />
            </p>
            {role?.lead && (
              // the lead is dimmed on the wrapper: the entrance animates the paragraph's own opacity
              <div className="max-w-[46ch] opacity-85">
                <Reveal as="p" className="text-sublead" delay={LEAD_DELAY}>
                  {role.lead[locale]}
                </Reveal>
              </div>
            )}
            {roleBlocks.map((b, i) =>
              SELF_REVEALING.has(b.kind) ? (
                <BlockView key={i} block={b} locale={locale} itemLevel={level(base, 2)} />
              ) : (
                <Reveal key={i} delay={CHIPS_DELAY}>
                  <BlockView block={b} locale={locale} itemLevel={level(base, 2)} />
                </Reveal>
              ),
            )}
          </div>
          {o.media && (
            <Reveal delay={BODY_DELAY} className="min-w-0">
              <AsideFigure media={o.media} locale={locale} />
            </Reveal>
          )}
        </div>
        {p.note && <p className="mt-6 text-sm text-fog-ink">{p.note[locale]}</p>}
      </Band>
    );
  }

  return (
    <Band tone="paper" theme={theme} id={id} labelledBy={`${id}-title`}>
      <div className="grid gap-x-[var(--gutter)] gap-y-8 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <H level={level(base, 1)} id={`${id}-title`} className={TAG}>
            {CHAPTER_LABEL.overview[locale]}
          </H>
          <p className="mt-5 max-w-[26ch] text-[clamp(1.5rem,1.05rem+1.9vw,2.6rem)] font-semibold leading-[1.12] tracking-[-0.02em]"><OpticalText text={p.glance.challenge[locale]} /></p>
        </div>
        {role && (
          <div className="flex flex-col gap-5 lg:col-span-5 lg:pt-12">
            {role.lead && <p className="text-sublead">{role.lead[locale]}</p>}
            {roleBlocks.map((b, i) => (
              <BlockView key={i} block={b} locale={locale} itemLevel={level(base, 2)} />
            ))}
          </div>
        )}
      </div>

      <dl className="mt-10 grid gap-[var(--gutter)] md:grid-cols-2">
        <div className="on-surface flex flex-col gap-3 rounded-[20px] p-5 sm:p-7">
          <dt className="text-sm text-fog-ink">{t.glance.approach}</dt>
          <dd className="m-0 text-[1.0625rem] font-medium leading-snug sm:text-[1.1875rem]">{p.glance.approach[locale]}</dd>
        </div>
        <div
          data-surface={isDarkHex(theme.brand) ? "dark" : undefined}
          className="flex flex-col gap-3 rounded-[20px] bg-[var(--case-brand)] p-5 text-[color:var(--case-brand-ink)] sm:p-7"
        >
          <dt className={`text-sm ${dimOn(theme)("opacity-75")}`}>{t.glance.outcome}</dt>
          <dd className="m-0 text-[1.0625rem] font-medium leading-snug sm:text-[1.1875rem]">{p.glance.outcome[locale]}</dd>
        </div>
      </dl>
      {p.note && <p className="mt-4 text-sm text-fog-ink">{p.note[locale]}</p>}
    </Band>
  );
}

/* ---------- sections that are one image ---------- */

/**
 * Single-image sections that follow one another, as one panel: the images fill it edge to edge and
 * touch, like the images of a Behance project. Only the panel's outer corners are rounded. They do
 * not fade in: a picture cut into several files must never show its joins.
 */
function ImageBand({ sections, theme, locale }: { sections: Section[]; theme: ProjectTheme; locale: Locale }) {
  return (
    <div className="panel contain image-stack">
      {sections.map((s) => {
        const image = soleImage(s);
        const tone = toneStyle(s.tone ?? "paper", theme);
        return (
          image && (
            <section key={bandId(s)} id={bandId(s)} data-surface={tone.dark ? "dark" : undefined} className={tone.className}>
              <FullImage media={image} locale={locale} />
            </section>
          )
        );
      })}
    </div>
  );
}

/* ---------- one band per section ---------- */

interface SectionBandProps {
  section: Section;
  theme: ProjectTheme;
  locale: Locale;
  base: number;
  flush: boolean;
}

function SectionBand({ section: s, theme, locale, base, flush }: SectionBandProps) {
  const id = bandId(s);
  const typeTitle = SECTION_META[s.type].title[locale];
  // without a heading of its own the section is named by its type, so the tag would only repeat it
  const tag = s.tag?.[locale] ?? (s.title ? typeTitle : undefined);
  const blocks = visibleBlocks(s.blocks);
  const clip = steppedClip(blocks);

  const head = (
    <div className="flex flex-col items-start gap-5">
      {tag && (
        <Reveal as="p" className={TAG}>
          {tag}
        </Reveal>
      )}
      <H level={level(base, 1)} id={`${id}-title`} className={`${BAND_TITLE} ${s.asideDiagram || clip?.frame === "mockup" ? TITLE_SIZE_DIAGRAM : s.split ? TITLE_SIZE_SPLIT : TITLE_SIZE}`}>
        <TwoTone text={s.title?.[locale] ?? typeTitle} muted={s.titleMuted?.[locale]} breakMuted={Boolean(s.asideDiagram)} />
      </H>
      {s.lead && (
        // the lead is dimmed on the wrapper: the entrance animates the paragraph's own opacity
        <div className="max-w-[60ch] opacity-85">
          <Reveal as="p" className="text-sublead" delay={LEAD_DELAY}>
            {s.lead[locale]}
          </Reveal>
        </div>
      )}
      {s.chips && (
        <Reveal delay={CHIPS_DELAY}>
          <ul className="flex flex-wrap gap-1.5">
            {s.chips[locale].map((c) => (
              <li key={c} className="band-chip rounded-full px-4 py-2 text-[0.9375rem]">
                {c}
              </li>
            ))}
          </ul>
        </Reveal>
      )}
    </div>
  );
  const note = s.note && (
    <Reveal as="p" className="text-sm text-fog-ink" delay={BODY_DELAY}>
      {s.note[locale]}
    </Reveal>
  );

  const body = blocks.map((b, i) =>
    // min-w-0: wide content (sliders, panning images) scrolls instead of stretching the layout
    SELF_REVEALING.has(b.kind) ? (
      <div key={i} className="min-w-0">
        <BlockView block={b} locale={locale} itemLevel={level(base, 2)} />
      </div>
    ) : (
      <Reveal key={i} className="min-w-0" delay={BODY_DELAY}>
        <BlockView block={b} locale={locale} itemLevel={level(base, 2)} />
      </Reveal>
    ),
  );

  if (clip && !s.aside && !s.asideDiagram) {
    return (
      <Band tone={s.tone ?? "paper"} theme={theme} id={id} labelledBy={`${id}-title`} flush={flush}>
        <ClipSteps media={clip} head={head} locale={locale} />
        {note && <div className="mt-6">{note}</div>}
      </Band>
    );
  }

  if (s.aside || s.asideDiagram) {
    return (
      <Band tone={s.tone ?? "paper"} theme={theme} id={id} labelledBy={`${id}-title`} flush={flush} tuck={Boolean(s.aside?.bleed?.bottom)}>
        <div className="grid items-center gap-x-[var(--gutter)] gap-y-10 lg:grid-cols-2" style={s.asideDiagram && isProductStructure(s.asideDiagram) ? BRAND_MARKS : undefined}>
          {/* phones and tablets always read the heading first; from lg the image may sit on the left.
              Below lg a diagram comes right after the heading, before the notes that are numbered after it:
              the column dissolves into the grid there and its parts take their order. */}
          <div className={`${s.asideDiagram ? "contents lg:flex" : "flex"} min-w-0 flex-col gap-8 ${s.asideSide === "start" ? "lg:order-last lg:pl-6" : "lg:pr-6"}`}>
            {s.asideDiagram ? <div className="order-1 min-w-0 lg:order-none">{head}</div> : head}
            {s.asideDiagram ? (
              <div className="order-3 flex min-w-0 flex-col gap-8 lg:order-none">
                {body}
                {note}
              </div>
            ) : (
              <>
                {body}
                {note}
              </>
            )}
          </div>
          {/* an image that overflows its card only fades in: moving it would lift its cut edge off the edge of the band */}
          <Reveal delay={BODY_DELAY} y={s.aside?.bleed ? 0 : undefined} className={`min-w-0 ${s.asideDiagram ? "order-2 lg:order-none" : ""}`}>
            {s.asideDiagram ? <AsideDiagramView diagram={s.asideDiagram} locale={locale} /> : s.aside && <AsideFigure media={s.aside} locale={locale} />}
          </Reveal>
        </div>
      </Band>
    );
  }

  return (
    <Band tone={s.tone ?? "paper"} theme={theme} id={id} labelledBy={`${id}-title`} flush={flush}>
      {s.split ? (
        <div className="grid items-center gap-x-[var(--gutter)] gap-y-10 lg:grid-cols-12">
          <div className={`lg:col-span-4 ${s.split === "start" ? "lg:pl-4" : "lg:pr-4"}`}>{head}</div>
          {/* phones and tablets always read heading first; from lg the blocks may sit on the left */}
          <div className={`flex min-w-0 flex-col gap-8 lg:col-span-8 ${s.split === "start" ? "lg:order-first" : ""}`}>{body}</div>
        </div>
      ) : (
        <>
          {head}
          {body.length > 0 && <div className="mt-10 flex flex-col gap-8">{body}</div>}
        </>
      )}
      {note && <div className="mt-6">{note}</div>}
    </Band>
  );
}

/* ---------- the diagram beside a section ---------- */

/**
 * The product-structure diagram numbers its cards in the project's brand colour, with white digits:
 * the legend beside it takes the same marks. Any other legend keeps the accent colour.
 */
const BRAND_MARKS = { "--legend-mark": "var(--case-brand)", "--legend-mark-ink": "#ffffff" } as CSSProperties;

/** The drawn diagram of a section: how three products connect, or an app's structure. */
function AsideDiagramView({ diagram, locale }: { diagram: AsideDiagram; locale: Locale }) {
  return isProductStructure(diagram) ? <ProductStructureDiagram data={diagram} locale={locale} /> : <AppStructureDiagram data={diagram} locale={locale} />;
}

/* ---------- the image beside a section ---------- */

/** An aside takes half the content width from lg up, and nearly the full viewport below. */
const ASIDE_SIZES = "(min-width: 1024px) 50vw, 100vw";
/** An image that runs past its box is drawn up to about 1.4 times as wide as the box. */
const ASIDE_BLEED_SIZES = "(min-width: 1024px) 70vw, 140vw";
/**
 * Share of the image, from its outer edge, over which a cut-out fades. Kept short: up to
 * about 1600px the band clips the image further in than this, so the fade is never seen;
 * it only softens the edge on wider screens, where the image ends before the band does.
 */
const BLEED_FADE = "8%";

/** % of the box → the CSS inset that lets the image run past that side. */
const outset = (percent = 0) => `${-percent}%`;

/**
 * One image beside a section. With `bleed` the image runs past its box (a hand
 * that overflows its card): the band clips it at its own edge, and on very wide
 * screens, where the image ends before the band does, its outer edge fades out.
 */
function AsideFigure({ media: m, locale }: { media: Media; locale: Locale }) {
  if (!m.src) return null;
  const b = m.bleed;
  const fit = m.fit === "contain" ? "object-contain" : "object-cover";

  if (!b) {
    return (
      <figure className="relative m-0 mx-auto w-full max-w-[560px] overflow-hidden rounded-shot sm:rounded-[20px] lg:max-w-none" style={{ aspectRatio: m.ratio }}>
        <CaseImage src={m.src} alt={m.alt[locale]} fill sizes={ASIDE_SIZES} className={fit} />
      </figure>
    );
  }

  const fade = b.left ? `linear-gradient(to right, transparent, #000 ${BLEED_FADE})` : b.right ? `linear-gradient(to left, transparent, #000 ${BLEED_FADE})` : undefined;
  const box: CSSProperties = {
    top: outset(b.top),
    right: outset(b.right),
    bottom: outset(b.bottom),
    left: outset(b.left),
    maskImage: fade,
    WebkitMaskImage: fade,
  };
  // below lg the card sits against the side its image overflows, so the band clips the image there as well
  const align = b.left ? "mr-auto" : b.right ? "ml-auto" : "mx-auto";
  return (
    <figure className={`relative m-0 ${align} w-full max-w-[560px] lg:max-w-none`} style={{ aspectRatio: m.ratio }}>
      <div className="absolute" style={box}>
        <CaseImage src={m.src} alt={m.alt[locale]} fill sizes={ASIDE_BLEED_SIZES} className={fit} />
      </div>
    </figure>
  );
}

/* ---------- closing ---------- */

interface ClosingProps extends BandBaseProps {
  base: number;
  page: boolean;
  /** where "ask about this project" writes to; empty when the settings have no email */
  email: string;
}

function ClosingBand({ project: p, theme, locale, base, page, email }: ClosingProps) {
  const t = getDict(locale).cs;
  const live = liveLink(p);
  const id = "cs-closing";
  const credits = [
    { title: t.meta.role, value: p.role[locale] },
    ...(p.scope ? [{ title: t.meta.scope, value: p.scope[locale] }] : []),
    ...(p.tools?.length ? [{ title: t.meta.tools, value: p.tools.join(" · ") }] : []),
  ];

  return (
    <Band tone="ink" theme={theme} id={id} labelledBy={`${id}-title`}>
      <H level={level(base, 1)} id={`${id}-title`} className="display max-w-[14ch] text-[clamp(2.25rem,1.2rem+5vw,5.5rem)] font-semibold">
        <TwoTone text={t.closing} />
      </H>
      <Reveal delay={LEAD_DELAY} className="mt-8 flex flex-wrap items-center gap-3">
        {email !== "" && (
          <Pill tone="light" href={`mailto:${email}?subject=${encodeURIComponent(p.title[locale])}`}>
            {t.ask}
          </Pill>
        )}
        {page && (
          <Pill tone="outline" href={`/${locale}#contact`}>
            {t.contact}
          </Pill>
        )}
        {live && (
          <Pill tone="outline" href={live.href}>
            {live.label[locale]}
          </Pill>
        )}
      </Reveal>
      <Reveal delay={CHIPS_DELAY}>
        <dl className="mt-12 grid gap-x-[var(--gutter)] gap-y-5 border-t border-line-ink pt-7 sm:grid-cols-3">
          {credits.map((c) => (
            <Fact key={c.title} title={c.title} value={c.value} />
          ))}
        </dl>
      </Reveal>
    </Band>
  );
}
