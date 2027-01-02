import { opticalMargin } from "@/lib/optical-margin";
import type { Locale } from "@/lib/i18n/config";
import { getSiteContent, getSiteDict } from "@/lib/site-content/server";
import { Reveal } from "@/components/ui/reveal";
import { TextReveal } from "@/components/ui/text-reveal";
import { ScrollPanel } from "@/components/ui/scroll-panel";

export async function Roots({ locale }: { locale: Locale }) {
  const t = (await getSiteDict(locale)).roots;
  const { productYears, carryOver, awards, education } = (await getSiteContent()).career;
  const figure = splitFigure(productYears);

  return (
    <ScrollPanel
      id="roots"
      labelledBy="roots-title"
      className="panel grain relative isolate overflow-hidden bg-panel text-white contain frame py-[var(--spacing-section)]"
    >
      <div className="grid grid-cols-6 gap-x-[var(--gutter)] gap-y-8 lg:grid-cols-12 lg:gap-y-10">
        <div id="roots-title" className="col-span-6 lg:col-span-12">
          <TextReveal as="h2" text={t.title} className="display text-display font-semibold" />
        </div>
        <Reveal as="p" className="col-span-6 max-w-xl text-lead text-white/80 lg:col-span-5 lg:col-start-8" delay={0.1}>
          {t.lead}
        </Reveal>
      </div>

      <div className="mt-16 grid gap-[var(--gutter)] lg:grid-cols-2">
        <Reveal className="flex flex-col rounded-[20px] bg-ink-3 p-6 sm:p-8">
          <h3 className="text-[1.5rem] font-semibold tracking-tight">{t.products}</h3>
          <p className="display mt-6 text-[clamp(4rem,10vw,7.5rem)] font-semibold leading-none" style={opticalMargin(figure.value)}>
            {figure.value}
            {figure.suffix && <span className="text-accent">{figure.suffix}</span>}
          </p>
          <p className="mt-2 text-sm text-white/70">{t.productsNote}</p>
          <div className="mt-auto pt-8">
            <p className="text-sm text-white/60">{t.carries}</p>
            <ul className="mt-3 flex flex-wrap gap-1.5">
              {carryOver[locale].map((item) => (
                <li key={item} className="rounded-full bg-white/[0.07] px-3 py-1.5 text-sm">
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </Reveal>

        <div className="grid gap-[var(--gutter)]">
          <Reveal delay={0.06} className="rounded-[20px] bg-surface p-6 text-fg sm:p-8">
            <div className="flex items-baseline justify-between gap-4">
              <h3 className="text-[1.5rem] font-semibold tracking-tight">{t.awards}</h3>
              <span className="text-sm text-fog-ink">{t.awardsNote}</span>
            </div>
            <ul className="mt-5 divide-y divide-line-ink">
              {awards.map((a) => (
                <li key={`${a.year}-${a.title.en}`} className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-3 gap-y-0.5 py-3 sm:grid-cols-[3rem_minmax(0,1fr)_auto] sm:gap-x-4">
                  <span className="col-span-2 text-sm tabular text-fog-ink sm:col-span-1">{a.year}</span>
                  <span className="text-[0.9375rem] leading-snug">{a.title[locale]}</span>
                  <span className={`whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ${a.first ? "bg-accent text-ink" : "bg-inset"}`}>
                    {a.result[locale]}
                  </span>
                </li>
              ))}
            </ul>
          </Reveal>

          <Reveal delay={0.12} className="rounded-[20px] bg-ink-3 p-6">
            <h3 className="text-sm text-white/60">{t.education}</h3>
            <p className="mt-3 text-lg font-semibold leading-snug">{education.degree[locale]}</p>
            <p className="mt-1 text-sm text-white/70">
              {[education.school[locale], education.period].filter(Boolean).join(" · ")}
            </p>
          </Reveal>
        </div>
      </div>
    </ScrollPanel>
  );
}

/** "7+" → "7" and "+": the number in the card's ink, what follows it in the accent colour. */
function splitFigure(value: string): { value: string; suffix: string } {
  const match = /^([^\d]*\d+(?:[.,]\d+)?)(.*)$/.exec(value.trim());
  return match ? { value: match[1], suffix: match[2] } : { value: value.trim(), suffix: "" };
}
