import { OpticalText } from "@/components/ui/optical-text";
import Link from "next/link";
import type { Locale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dictionary";
import type { ProjectCard } from "@/lib/site-content/types";
import { CaseHero } from "@/components/case-study/case-study";
import { LockBadge } from "@/components/work/lock-overlay";
import { ProjectCover } from "@/components/work/project-cover";
import { UnlockOnPage } from "@/components/work/unlock-form";

interface LockedCaseStudyProps {
  /** Only what a project card shows: the case study itself never reaches this component. */
  card: ProjectCard;
  locale: Locale;
}

/**
 * The case-study page of a locked project, for a visitor who has not unlocked it:
 * the page heading, the cover under its veil and the password form. No case-study content.
 */
export function LockedCaseStudy({ card, locale }: LockedCaseStudyProps) {
  const dict = getDict(locale);
  const t = dict.lock;

  return (
    <article className="flex flex-col">
      <CaseHero project={card} locale={locale} headingLevel={1} variant="page" />

      <div className="contain">
        <div className="frame mt-[var(--frame)] grid gap-[var(--gutter)] pb-12 lg:grid-cols-12">
          <ProjectCover
            project={card}
            locale={locale}
            size="hero"
            decorative
            showTitle={false}
            locked
            className="aspect-[4/3] w-full rounded-[22px] lg:col-span-7 lg:aspect-auto lg:min-h-[30rem]"
          />
          <section aria-labelledby="locked-title" className="flex flex-col justify-center rounded-[26px] bg-surface p-5 sm:p-8 lg:col-span-5">
            <LockBadge />
            <h2 id="locked-title" className="mt-5 text-[clamp(1.6rem,4vw,2.1rem)] font-semibold leading-[1.05] tracking-tight">
              <OpticalText text={t.title} />
            </h2>
            <p className="mt-3 text-[0.9375rem] leading-snug text-fg/75">{t.lead}</p>
            <UnlockOnPage slug={card.slug} locale={locale} />
            <Link href={`/${locale}#work`} className="mt-5 inline-flex min-h-11 items-center self-start text-sm font-medium underline underline-offset-2">
              {dict.cs.allWork}
            </Link>
          </section>
        </div>
      </div>
    </article>
  );
}
