import { OpticalText } from "@/components/ui/optical-text";
import { projectChip, type PublishedProject } from "@/lib/career";
import type { Locale } from "@/lib/i18n/config";
import { getSiteContent, getSiteDict } from "@/lib/site-content/server";
import { Reveal } from "@/components/ui/reveal";
import { TextReveal } from "@/components/ui/text-reveal";
import { Pill } from "@/components/ui/pill";
import { SocialIcon } from "@/components/ui/social-icon";
import { ProjectLink } from "@/components/work/project-link";
import { IconArrowUpRight } from "@/components/ui/icons";

export async function Experience({ locale }: { locale: Locale }) {
  const [dict, content] = await Promise.all([getSiteDict(locale), getSiteContent()]);
  const t = dict.experience;
  const newTab = dict.footer.newTab;
  const { site, roles } = content;
  // Only what a chip needs: the case studies themselves stay on the server.
  const published: PublishedProject[] = content.projects.map(({ slug, title }) => ({ slug, title }));

  return (
    <section id="experience" aria-labelledby="experience-title" className="panel bg-surface text-fg contain frame py-[var(--spacing-section)]">
      <div className="flex flex-wrap items-end justify-between gap-8">
        <div id="experience-title">
          <TextReveal as="h2" text={t.title} className="display text-display font-semibold" />
          {/* The title's descenders ("p") hang ~0.16em below its tight line box — clear them, scaled to the title size. */}
          <p className="display mt-[calc(var(--text-display)*0.3)] text-[clamp(1.6rem,4.5vw,2.75rem)] font-semibold text-fg/50">
            <OpticalText text={t.since} />
          </p>
        </div>
        {/* No LinkedIn address in the settings: no button, rather than a link to nowhere. */}
        {site.linkedin !== "" && (
          <Reveal delay={0.1}>
            <Pill tone="dark" href={site.linkedin} icon={<SocialIcon name="linkedin" />}>
              {t.linkedin}
            </Pill>
          </Reveal>
        )}
      </div>

      <ol className="mt-16">
        {roles.map((r) => (
          <Reveal as="li" key={`${r.company}-${r.start.en}`}>
            <article className="group grid grid-cols-6 gap-x-[var(--gutter)] gap-y-4 border-t border-line-ink py-9 lg:grid-cols-12">
              <p className="col-span-6 text-sm tabular text-fog-ink sm:col-span-2">
                <span className="whitespace-nowrap">{r.start[locale]} —</span>{" "}
                <span className="whitespace-nowrap">{r.end[locale]}</span>
              </p>
              <div className="col-span-6 sm:col-span-4 lg:col-span-5">
                <h3 className="text-[clamp(1.6rem,1rem+1.5vw,2.25rem)] font-semibold leading-[1.05] tracking-[-0.02em]">
                  <OpticalText text={r.company} />
                </h3>
                <p className="mt-1.5 font-medium">{r.title[locale]}</p>
              </div>
              <div className="col-span-6 sm:col-span-4 sm:col-start-3 lg:col-span-5 lg:col-start-auto">
                <p className="text-[0.9375rem] sm:text-[1.0625rem] leading-relaxed">{r.summary[locale]}</p>
                {r.selected.length > 0 && (
                  <ul className="mt-4 flex flex-wrap gap-1.5" aria-label={t.selected}>
                    {r.selected.map((key) => {
                      const chip = projectChip(key, published, locale, r.links);
                      return (
                        <li key={key}>
                          {chip.kind === "caseStudy" ? (
                            <ProjectLink
                              slug={chip.slug}
                              locale={locale}
                              className="group/chip inline-flex min-h-9 items-center gap-1.5 rounded-full bg-solid px-3.5 text-[0.8125rem] font-medium text-on-solid transition-[background-color,color,transform] duration-300 hover:bg-accent hover:text-ink active:scale-95"
                            >
                              {chip.title}
                              <IconArrowUpRight className="h-3.5 w-3.5" />
                            </ProjectLink>
                          ) : (
                            <ExternalChip name={chip.name} href={chip.href} newTab={newTab} />
                          )}
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </article>
          </Reveal>
        ))}
      </ol>
    </section>
  );
}

interface ExternalChipProps {
  name: string;
  href?: string;
  newTab: string;
}

/** A project without a case study: links to its public page (from the CV) when there is one, else a plain label. */
function ExternalChip({ name, href, newTab }: ExternalChipProps) {
  const cls = "inline-flex min-h-9 items-center gap-1.5 rounded-full bg-inset px-3.5 text-[0.8125rem]";
  if (!href) return <span className={cls}>{name}</span>;
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`${name} ${newTab}`}
      className={`${cls} transition-[background-color,color,transform] duration-300 hover:bg-solid hover:text-on-solid active:scale-95`}
    >
      {name}
      <IconArrowUpRight className="h-3.5 w-3.5 opacity-50" />
    </a>
  );
}
