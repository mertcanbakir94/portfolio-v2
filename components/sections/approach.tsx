import { opticalFigureMargin } from "@/lib/optical-margin";
import { localizeAffixes, type Locale } from "@/lib/i18n/config";
import { getSiteContent, getSiteDict } from "@/lib/site-content/server";
import { Reveal } from "@/components/ui/reveal";
import { TextReveal } from "@/components/ui/text-reveal";
import { Counter } from "@/components/ui/counter";

export async function Approach({ locale }: { locale: Locale }) {
  const [dict, { stats, approach }] = await Promise.all([getSiteDict(locale), getSiteContent()]);
  const t = dict.approach;

  return (
    <section
      id="approach"
      aria-labelledby="approach-title"
      className="panel relative isolate overflow-hidden bg-surface text-fg contain frame py-[var(--spacing-section)]"
    >
      <div className="grid grid-cols-6 gap-x-[var(--gutter)] gap-y-8 lg:grid-cols-12 lg:gap-y-10">
        <div id="approach-title" className="col-span-6 lg:col-span-12">
          <TextReveal as="h2" text={t.title} className="display text-display font-semibold" />
        </div>
        <Reveal as="p" className="col-span-6 max-w-xl text-lead text-fg/75 lg:col-span-5 lg:col-start-8" delay={0.1}>
          {t.lead}
        </Reveal>
      </div>

      <dl className="mt-16 grid grid-cols-2 gap-x-[var(--gutter)] gap-y-10 border-t border-line-ink pt-10 lg:grid-cols-4">
        {stats.map((s, i) => (
          <Reveal key={`${i}-${s.label.en}`} delay={i * 0.07}>
            <dt className="sr-only">{s.label[locale]}</dt>
            <dd
              className="display text-[clamp(2.75rem,7vw,5rem)] font-semibold tabular"
              style={opticalFigureMargin(`${localizeAffixes(locale, s.prefix, s.suffix).prefix ?? ""}${s.value}`)}
            >
              <Counter to={s.value} {...localizeAffixes(locale, s.prefix, s.suffix)} />
            </dd>
            {/* the label is read once, from the <dt> above */}
            <dd aria-hidden className="mt-2 max-w-[18ch] text-sm text-fog-ink">{s.label[locale]}</dd>
          </Reveal>
        ))}
      </dl>

      <ol className="mt-16 grid gap-[var(--gutter)] sm:grid-cols-2 lg:grid-cols-4">
        {approach.map((step, i) => (
          <Reveal as="li" key={`${i}-${step.title.en}`} delay={i * 0.08} className="flex">
            <article className="flex w-full flex-col rounded-[20px] bg-inset p-5 sm:p-6">
              <div className="flex gap-1.5" aria-hidden>
                {approach.map((_, d) => (
                  <span
                    key={d}
                    className={`h-1.5 w-1.5 rounded-full ${d <= i ? "bg-accent" : "bg-fg/15"}`}
                  />
                ))}
              </div>
              <h3 className="mt-6 text-[1.5rem] sm:mt-10 font-semibold leading-tight tracking-tight">{step.title[locale]}</h3>
              <p className="mt-2 text-[0.9375rem] leading-relaxed text-fg/75">{step.body[locale]}</p>
            </article>
          </Reveal>
        ))}
      </ol>
    </section>
  );
}
