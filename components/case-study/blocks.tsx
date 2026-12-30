import { CaseImage } from "@/components/case-study/case-image";
import { localizePercent, type Locale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dictionary";
import type { Block, Column, JourneyStage, Sentiment, Swatch } from "@/lib/case-study/types";
import { Reveal } from "@/components/ui/reveal";
import { IconArrowRight } from "@/components/ui/icons";
import { H, type HeadingLevel } from "@/components/case-study/heading";
import { FullImage, Gallery, Versions } from "@/components/case-study/media";
import { Timeline } from "@/components/case-study/timeline";
import { Bento } from "@/components/case-study/bento";
import { Legend } from "@/components/case-study/app-structure";
import { SwipeScroller } from "@/components/ui/swipe-scroller";

interface BlockProps {
  block: Block;
  locale: Locale;
  /** heading level for titles inside the block (cards, steps, personas…) */
  itemLevel: HeadingLevel;
}

/* `on-surface` (globals.css) is the card surface: white, with the default text and muted colours on any band. */
const CARD = "on-surface rounded-[20px] p-5 sm:p-6";

/** Renders one content block. Unknown or empty blocks render nothing. */
export function BlockView({ block: b, locale, itemLevel }: BlockProps) {
  const t = getDict(locale).cs;

  switch (b.kind) {
    case "text":
      return (
        <div className="flex max-w-[62ch] flex-col gap-4 text-[0.9375rem] sm:text-[1.0625rem] leading-relaxed">
          {b.paragraphs[locale].map((p) => (
            <p key={p}>{p}</p>
          ))}
        </div>
      );

    case "list":
      return b.style === "chips" ? (
        <ul className="flex flex-wrap gap-1.5">
          {b.items[locale].map((item) => (
            <li key={item} className="on-surface rounded-full px-4 py-2 text-[0.9375rem]">
              {item}
            </li>
          ))}
        </ul>
      ) : (
        <ul className="flex max-w-[62ch] flex-col gap-2.5 text-[0.9375rem] sm:text-[1.0625rem] leading-relaxed">
          {b.items[locale].map((item) => (
            <li key={item} className="flex gap-3">
              <span aria-hidden className="mt-[0.6em] h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
              {item}
            </li>
          ))}
        </ul>
      );

    case "steps":
      return <StepsPanel steps={b.steps[locale]} itemLevel={itemLevel} />;

    case "cards":
      return (
        <ul className={`grid gap-[var(--gutter)] sm:grid-cols-2 ${b.columns === 3 ? "lg:grid-cols-3" : ""}`}>
          {b.items[locale].map((c, i) => (
            <Reveal as="li" key={c.title} delay={i * 0.05} className={CARD}>
              {/* `num` lets the bands layout set these marks in a neutral tone (globals.css) */}
              {b.numbered && <span className="num tabular text-sm font-semibold text-accent">{String(i + 1).padStart(2, "0")}</span>}
              <H level={itemLevel} className={`${b.numbered ? "mt-3" : ""} text-lg font-semibold leading-snug tracking-tight`}>
                {c.title}
              </H>
              <p className="mt-1.5 text-[0.9375rem] leading-relaxed text-fg/75">{c.body}</p>
            </Reveal>
          ))}
        </ul>
      );

    case "legend":
      return <Legend items={b.items[locale]} itemLevel={itemLevel} />;

    case "columns":
      return <Columns items={b.items[locale]} numbered={b.numbered} chips={b.chips} stack={b.stack} itemLevel={itemLevel} />;

    case "timeline":
      return <Timeline units={b.units[locale]} bars={b.bars} locale={locale} label={t.scrollChart} />;

    case "bento":
      return <Bento cells={b.cells} locale={locale} />;

    case "swatches":
      return <Swatches items={b.items} locale={locale} />;

    case "metrics":
      return (
        // four figures (the panel's "Rakam şeridi") make one row on wide screens, two on tablets
        <ul className={`grid gap-[var(--gutter)] ${b.items.length === 4 ? "sm:grid-cols-2 lg:grid-cols-4" : b.items.length >= 3 ? "md:grid-cols-3" : "sm:grid-cols-2"}`}>
          {b.items.map((m, i) => (
            <Reveal as="li" key={m.label.en} delay={i * 0.06} className={`${CARD} flex flex-col justify-between gap-5`}>
              {m.value && <span className="display text-[clamp(2.5rem,6vw,4.25rem)] font-semibold tabular">{localizePercent(m.value, locale)}</span>}
              <span className={m.value ? "text-[0.9375rem] text-fg/75" : "text-lg font-medium leading-snug"}>{m.label[locale]}</span>
            </Reveal>
          ))}
        </ul>
      );

    case "decisions":
      return (
        <ol className="flex flex-col">
          {b.items[locale].map((d, i) => (
            <Reveal as="li" key={d.decision} delay={i * 0.05} className="grid grid-cols-[2.25rem_minmax(0,1fr)] gap-x-3 border-t border-line-ink py-6 first:border-t-0 first:pt-0">
              <span className="tabular pt-0.5 text-sm font-semibold text-accent">{String(i + 1).padStart(2, "0")}</span>
              <div>
                <H level={itemLevel} className="text-[1.3rem] font-semibold leading-tight tracking-tight">
                  {d.decision}
                </H>
                {d.instead && (
                  <p className="mt-1.5 text-sm text-fog-ink">
                    {t.instead}: <span className="line-through decoration-fg/30">{d.instead}</span>
                  </p>
                )}
                <p className="mt-3 max-w-[62ch] text-[0.9375rem] sm:text-[1.0625rem] leading-relaxed">
                  <span className="sr-only">{t.why}: </span>
                  {d.why}
                </p>
              </div>
            </Reveal>
          ))}
        </ol>
      );

    case "quote":
      return (
        <figure className="border-l-2 border-accent pl-5">
          <blockquote className="text-[clamp(1.3rem,1rem+1vw,1.75rem)] font-medium leading-snug tracking-tight">“{b.text[locale]}”</blockquote>
          {b.cite && <figcaption className="mt-3 text-sm text-fog-ink">{b.cite[locale]}</figcaption>}
        </figure>
      );

    case "callout":
      return (
        <div data-surface="dark" className="grain relative isolate overflow-hidden rounded-[20px] bg-panel p-6 text-white sm:p-8">
          <p className="text-sm font-medium text-accent">{b.title[locale]}</p>
          <p className="mt-3 text-[clamp(1.25rem,1rem+0.9vw,1.75rem)] font-medium leading-snug tracking-tight">{b.body[locale]}</p>
        </div>
      );

    case "flow":
      return <Flow nodes={b.nodes[locale]} label={b.label?.[locale]} chips={b.style === "chips"} />;

    case "personas":
      return (
        <ul className="grid gap-[var(--gutter)] md:grid-cols-2">
          {b.items[locale].map((p, i) => (
            // the hairline keeps a white card apart from the page colour behind it
            <Reveal as="li" key={p.name} delay={i * 0.06} className={`${CARD} flex flex-col gap-4 ring-1 ring-inset ring-line-ink`}>
              <div className="flex items-center gap-4 sm:gap-5">
                {p.portrait?.src ? (
                  <span className={`relative block ${PORTRAIT_W} shrink-0 overflow-hidden rounded-[16px]`} style={{ aspectRatio: p.portrait.ratio }}>
                    <CaseImage src={p.portrait.src} alt={p.portrait.alt[locale]} fill sizes={PORTRAIT_SIZES} className="object-cover" />
                  </span>
                ) : (
                  <span aria-hidden className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-solid text-lg font-semibold text-on-solid">
                    {p.name.charAt(0)}
                  </span>
                )}
                <div className="min-w-0">
                  <H level={itemLevel} className="text-[1.375rem] font-semibold leading-tight tracking-tight">
                    {p.name}
                  </H>
                  <p className="mt-0.5 text-[0.8125rem] leading-snug text-fog-ink">{p.role}</p>
                  {p.quote && <p className="mt-3 text-[0.9375rem] font-medium leading-normal">“{p.quote}”</p>}
                </div>
              </div>
              <div className="grid flex-1 gap-3 sm:grid-cols-2">
                <PersonaList title={t.goals} items={p.goals} />
                <PersonaList title={t.frustrations} items={p.frustrations} />
              </div>
            </Reveal>
          ))}
        </ul>
      );

    case "journey":
      return <Journey stages={b.stages[locale]} locale={locale} />;

    case "table":
      return (
        <SwipeScroller className="on-surface overflow-x-auto overflow-y-hidden rounded-[20px]" focusable>
          <table className="w-full min-w-[520px] text-left text-[0.9375rem]">
            <thead>
              <tr className="border-b border-line-ink">
                {b.columns[locale].map((c, i) => (
                  <th key={i} scope="col" className="px-5 py-4 text-sm font-medium text-fog-ink">
                    {c}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {b.rows[locale].map((row, r) => (
                <tr key={r} className="border-b border-line-ink last:border-0">
                  {row.map((cell, c) =>
                    c === 0 ? (
                      <th key={c} scope="row" className="px-5 py-4 font-medium">
                        {cell}
                      </th>
                    ) : (
                      <td key={c} className="px-5 py-4">
                        {cell}
                      </td>
                    ),
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </SwipeScroller>
      );

    case "media":
      return <Gallery items={b.items} layout={b.layout} captions={b.captions} locale={locale} />;

    case "image":
      return <FullImage media={b.media} locale={locale} className="rounded-[18px]" />;

    case "versions":
      return <Versions items={b.items} boxed={b.boxed} locale={locale} />;
  }
}

/** Width of a persona portrait: small on phones, so the name and quote keep most of the card. */
const PORTRAIT_W = "w-[88px] sm:w-[120px]";
const PORTRAIT_SIZES = "(min-width: 640px) 120px, 88px";

/** Process steps on a dark panel — the site's signature surface. */
function StepsPanel({ steps, itemLevel }: { steps: { title: string; body: string }[]; itemLevel: HeadingLevel }) {
  const cols = steps.length >= 4 ? "md:grid-cols-2 lg:grid-cols-4" : steps.length === 3 ? "md:grid-cols-3" : "md:grid-cols-2";
  return (
    <div data-surface="dark" className="panel grain relative isolate bg-panel p-4 text-white sm:p-6">
      <ol className={`grid gap-[var(--gutter)] ${cols}`}>
        {steps.map((s, i) => (
          <Reveal as="li" key={s.title} delay={i * 0.08} className="flex">
            <article className="flex w-full flex-col rounded-[20px] bg-ink-3 p-5 sm:p-6">
              <div className="flex items-center justify-between gap-3">
                <div className="flex gap-1.5" aria-hidden>
                  {steps.map((_, d) => (
                    <span key={d} className={`h-1.5 w-1.5 rounded-full ${d <= i ? "bg-accent" : "bg-white/20"}`} />
                  ))}
                </div>
                <span className="tabular text-xs text-white/50">{String(i + 1).padStart(2, "0")}</span>
              </div>
              <H level={itemLevel} className="mt-8 text-[1.3rem] font-semibold leading-tight tracking-tight">
                {s.title}
              </H>
              <p className="mt-2 text-[0.9375rem] leading-relaxed text-white/75">{s.body}</p>
            </article>
          </Reveal>
        ))}
      </ol>
    </div>
  );
}

interface FlowProps {
  nodes: string[];
  /** a line above the flow that says what it shows */
  label?: string;
  /** quieter look: plain numbers, and the last node (the result) as a dark chip without one */
  chips?: boolean;
}

/** A simple ordered flow: a stepper with a rail on phones, a wrapping row with arrows from sm up. */
function Flow({ nodes, label, chips }: FlowProps) {
  const last = nodes.length - 1;
  return (
    <div className="flex flex-col gap-3.5">
      {label && <p className="text-sm text-fog-ink">{label}</p>}
      <FlowRail nodes={nodes} chips={chips} />
      <ol className="hidden flex-wrap items-center gap-2 sm:flex">
        {nodes.map((n, i) => (
          <li key={n} className="flex items-center gap-2">
            {chips ? (
              <span className={`inline-flex min-h-10 items-center gap-2 rounded-full px-4 py-2 text-[0.9375rem] font-medium ${i === last ? "bg-solid text-on-solid ring-1 ring-inset ring-white/15" : "on-surface"}`}>
                {i < last && <span className="tabular text-[0.8125rem] text-fog-ink">{i + 1}</span>}
                {n}
              </span>
            ) : (
              <span className="on-surface inline-flex min-h-11 items-center gap-2.5 rounded-full py-2 pl-2 pr-4 text-[0.9375rem] font-medium">
                <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-full text-xs tabular ${i === last ? "bg-accent text-accent-ink" : "bg-solid text-on-solid"}`}>{i + 1}</span>
                {n}
              </span>
            )}
            {i < last && <IconArrowRight aria-hidden className="h-4 w-4 shrink-0 text-fog-ink" />}
          </li>
        ))}
      </ol>
    </div>
  );
}

/** space under a step on the rail, which is also the length of the rail between two badges */
const RAIL_GAP = "pb-4";

/**
 * The flow on phones: one step per row, each badge joined to the next by a rail, so the order
 * reads top to bottom without arrows. The last node is the result and is set apart.
 */
function FlowRail({ nodes, chips }: Pick<FlowProps, "nodes" | "chips">) {
  const last = nodes.length - 1;
  return (
    <ol className="flex flex-col sm:hidden">
      {nodes.map((n, i) => {
        const isResult = i === last;
        const badge = isResult ? (chips ? "bg-solid text-on-solid ring-1 ring-inset ring-white/15" : "bg-accent text-accent-ink") : chips ? "on-surface ring-1 ring-inset ring-line-ink" : "bg-solid text-on-solid";
        return (
          <li key={n} className="grid grid-cols-[2rem_minmax(0,1fr)] gap-x-3">
            <span className="flex flex-col items-center">
              <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-full text-[0.8125rem] font-medium tabular ${badge}`}>
                {chips && isResult ? <IconArrowRight aria-hidden className="h-3.5 w-3.5" /> : i + 1}
              </span>
              {!isResult && <span aria-hidden className="w-px flex-1 bg-current opacity-20" />}
            </span>
            <span className={isResult ? "" : RAIL_GAP}>
              <span className={`flex min-h-8 items-center text-[0.9375rem] leading-snug ${isResult ? "font-semibold" : "font-medium"}`}>{n}</span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}

/* Grid classes by number of columns: phones stack, wider screens sit side by side. */
const COLUMN_GRID: Record<number, string> = {
  1: "",
  2: "md:grid-cols-2",
  3: "md:grid-cols-3",
  4: "sm:grid-cols-2 lg:grid-cols-4",
  5: "sm:grid-cols-2 lg:grid-cols-5",
  6: "grid-cols-2 md:grid-cols-3 xl:grid-cols-6",
};
const MAX_COLUMNS = 6;
/** seconds between two columns as they come in */
const ITEM_STAGGER = 0.06;

/* A column in one of the project's theme colours; the fallbacks keep it readable outside the bands layout. */
const COLUMN_TONE: Record<NonNullable<Column["tone"]>, string> = {
  brand: "bg-[var(--case-brand,var(--color-panel))] text-[color:var(--case-brand-ink,#fff)]",
  accent: "bg-[var(--case-accent,var(--color-paper-3))] text-[color:var(--case-accent-ink,var(--color-fg))]",
  ink: "bg-solid text-on-solid",
  // a tint of the band's own text colour: reads on a dark band and on a light one
  soft: "bg-current/8",
};

interface ColumnsProps {
  items: Column[];
  numbered?: boolean;
  chips?: boolean;
  /** one under the other at every width, e.g. beside an image */
  stack?: boolean;
  itemLevel: HeadingLevel;
}

/** Side-by-side columns: a structure diagram, a decision flow or a comparison. */
function Columns({ items, numbered, chips, stack, itemLevel }: ColumnsProps) {
  const grid = stack ? "" : (COLUMN_GRID[Math.min(items.length, MAX_COLUMNS)] ?? "");
  return (
    <ul className={`grid gap-[var(--gutter)] ${grid}`}>
      {items.map((c, i) => (
        <Reveal as="li" key={`${c.kicker ?? ""}${c.title ?? ""}${i}`} delay={i * ITEM_STAGGER} className={`flex flex-col gap-4 rounded-[20px] p-5 sm:p-6 ${c.tone ? COLUMN_TONE[c.tone] : "on-surface"}`}>
          {(numbered || c.kicker || c.title) && (
            <div className="flex items-start gap-3">
              {numbered && (
                <span aria-hidden className="tabular grid h-7 w-7 shrink-0 place-items-center rounded-full bg-solid text-xs font-semibold text-on-solid">
                  {i + 1}
                </span>
              )}
              <div className="min-w-0">
                {/* opacity, not a grey: the column may sit on white or on a theme colour */}
                {c.kicker && <p className="text-sm opacity-70">{c.kicker}</p>}
                {c.title && (
                  <H level={itemLevel} className={`${stack ? "text-xl sm:text-[1.375rem]" : "text-lg"} font-semibold leading-snug tracking-tight`}>
                    {c.title}
                  </H>
                )}
              </div>
            </div>
          )}
          {c.text && <p className="-mt-2 text-[0.9375rem] leading-snug opacity-75">{c.text}</p>}
          {c.items && <ColumnItems items={c.items} variant={chips ? "chips" : numbered ? "options" : "list"} toned={Boolean(c.tone)} />}
          {c.rows?.map((r) => (
            <div key={r.label} className="border-t border-current/15 pt-4">
              <p className="text-sm opacity-70">{r.label}</p>
              <p className="mt-1 text-[0.9375rem] leading-relaxed">{r.text}</p>
            </div>
          ))}
        </Reveal>
      ))}
    </ul>
  );
}

interface ColumnItemsProps {
  items: string[];
  variant: "chips" | "options" | "list";
  /** the column has a theme colour, so entries sit on white instead of paper */
  toned: boolean;
}

function ColumnItems({ items, variant, toned }: ColumnItemsProps) {
  if (variant === "list") {
    return (
      <ul className="flex flex-col gap-2 text-[0.9375rem] leading-snug opacity-80">
        {items.map((it) => (
          <li key={it}>{it}</li>
        ))}
      </ul>
    );
  }
  const surface = toned ? "on-surface" : "bg-[var(--card-inset,var(--color-inset))]";
  const shape = variant === "chips" ? "rounded-full px-3.5 py-1.5" : "rounded-[10px] px-3 py-1.5";
  return (
    <ul className={variant === "chips" ? "flex flex-wrap gap-1.5" : "flex flex-col gap-1.5"}>
      {items.map((it) => (
        <li key={it} className={`${surface} ${shape} text-[0.9375rem] leading-snug`}>
          {it}
        </li>
      ))}
    </ul>
  );
}

/** Colour tokens: a block of the colour, its role name and its value. */
function Swatches({ items, locale }: { items: Swatch[]; locale: Locale }) {
  return (
    <ul className="grid grid-cols-2 gap-[var(--gutter)] sm:grid-cols-3 lg:grid-cols-5">
      {items.map((s) => (
        <li key={s.value + s.name.en} className="flex flex-col gap-2">
          {/* the hairline keeps white and near-white tokens visible on a white band */}
          <span aria-hidden className="block h-20 rounded-[14px] ring-1 ring-inset ring-line-ink" style={{ background: s.value }} />
          <span className="text-sm leading-snug">
            <span className="block font-medium">{s.name[locale]}</span>
            <span className="tabular block text-fog-ink">{s.value}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}

function PersonaList({ title, items }: { title: string; items: string[] }) {
  return (
    // an inner card: the page colour inside a white card, white inside a page-coloured one
    <div className="rounded-[14px] bg-[var(--card-inset,var(--color-inset))] p-4">
      <p className="text-xs font-medium text-fog-ink">{title}</p>
      <ul className="mt-2.5 flex flex-col gap-1.5 text-sm leading-snug">
        {items.map((it) => (
          <li key={it} className="flex gap-2">
            <span aria-hidden className="mt-[0.55em] h-[5px] w-[5px] shrink-0 rounded-full bg-fg/45" />
            {it}
          </li>
        ))}
      </ul>
    </div>
  );
}

const SENTIMENT_BAR: Record<Sentiment, string> = {
  positive: "bg-fg",
  neutral: "bg-fg/25",
  negative: "bg-accent",
};

function Journey({ stages, locale }: { stages: JourneyStage[]; locale: Locale }) {
  const t = getDict(locale).cs;
  return (
    // runs to the screen edges while it scrolls; content still starts on the text edge. A swipe moves one stage on, centred (lib/use-swipe.ts)
    <SwipeScroller
      items=":scope > ol > li"
      role="group"
      aria-label={t.slides}
      focusable
      dots={{ count: stages.length, label: t.slides, dotLabel: t.slide, className: "lg:hidden" }}
      className="no-bar snap-x snap-mandatory overflow-x-auto max-lg:overflow-y-hidden mx-[calc(50%-50vw)] px-[calc(50vw-50%)] lg:mx-0 lg:overflow-visible lg:px-0">
      <ol className="grid min-w-[640px] auto-cols-fr grid-flow-col gap-[var(--gutter)] [&>li]:snap-center [&>li]:snap-always">
        {stages.map((s, i) => (
          <li key={s.stage} className={`${CARD} flex flex-col gap-3`}>
            <span className="tabular text-xs text-fog-ink">{String(i + 1).padStart(2, "0")}</span>
            <p className="text-lg font-semibold leading-tight">{s.stage}</p>
            <span className={`h-1.5 w-full rounded-full ${SENTIMENT_BAR[s.sentiment]}`} aria-hidden />
            <span className="text-xs font-medium text-fog-ink">{t.sentiment[s.sentiment]}</span>
            <p className="text-[0.9375rem] leading-snug">{s.doing}</p>
            {s.opportunity && (
              <p className="mt-auto rounded-[12px] bg-[var(--card-inset,var(--color-inset))] px-3 py-2 text-sm leading-snug">
                <span className="font-medium">{t.opportunity}:</span> {s.opportunity}
              </p>
            )}
          </li>
        ))}
      </ol>
    </SwipeScroller>
  );
}
