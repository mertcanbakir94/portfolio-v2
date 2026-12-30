import type { Locale } from "@/lib/i18n/config";
import { getSiteContent, getSiteDict } from "@/lib/site-content/server";
import { Reveal } from "@/components/ui/reveal";
import { TextReveal } from "@/components/ui/text-reveal";

export async function Capabilities({ locale }: { locale: Locale }) {
  const t = (await getSiteDict(locale)).caps;
  const { skills, languages } = (await getSiteContent()).career;
  const [core, ...rest] = skills;

  return (
    <section id="capabilities" aria-labelledby="capabilities-title" className="on-page text-fg contain frame">
      <div id="capabilities-title">
        <TextReveal as="h2" text={t.title} className="display text-display font-semibold" />
      </div>

      <div className="mt-10 grid grid-cols-6 gap-x-[var(--gutter)] gap-y-10 lg:mt-14 lg:grid-cols-12 lg:items-start">
        <div className="col-span-6 lg:sticky lg:top-[calc(var(--header-h)+2rem)] lg:col-span-4">
          <Reveal as="p" className="max-w-sm text-[0.9375rem] sm:text-[1.0625rem] leading-relaxed" delay={0.1}>
            {t.lead}
          </Reveal>
          <Reveal delay={0.15} className="mt-8">
            <h3 className="sr-only">{t.languages}</h3>
            <p className="flex flex-wrap gap-x-5 gap-y-1 text-sm">
              {languages.map((l) => (
                <span key={`${l.name.en}-${l.level.en}`}>
                  <span className="font-medium">{l.name[locale]}</span> <span className="text-fog-ink">{l.level[locale]}</span>
                </span>
              ))}
            </p>
          </Reveal>
        </div>

        <div className="col-span-6 grid gap-[var(--gutter)] lg:col-span-8">
          {core && (
            <Reveal className="rounded-[20px] bg-panel p-6 text-white sm:p-8" data-surface="dark">
              <h3 className="text-[1.5rem] font-semibold tracking-tight">{core.group[locale]}</h3>
              <ul className="mt-6 flex flex-wrap gap-2">
                {core.items[locale].map((s) => (
                  <li key={s} className="rounded-full bg-white/[0.08] px-3.5 py-1.5 text-sm">
                    {s}
                  </li>
                ))}
              </ul>
            </Reveal>
          )}
          <div className="grid gap-[var(--gutter)] sm:grid-cols-2">
            {rest.map((g, i) => (
              // an odd group count: the first card takes the full row so the grid never leaves an orphan
              <Reveal
                key={`${i}-${g.group.en}`}
                delay={0.06 * (i + 1)}
                className={`rounded-[20px] bg-surface p-6 ${rest.length % 2 === 1 && i === 0 ? "sm:col-span-2" : ""}`}
              >
                <h3 className="text-lg font-semibold tracking-tight">{g.group[locale]}</h3>
                <ul className="mt-4 flex flex-wrap gap-1.5">
                  {g.items[locale].map((s) => (
                    <li key={s} className="rounded-full bg-inset px-3 py-1 text-sm">
                      {s}
                    </li>
                  ))}
                </ul>
              </Reveal>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
