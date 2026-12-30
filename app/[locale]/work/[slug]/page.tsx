import { headers } from "next/headers";
import { NONCE_HEADER } from "@/lib/site-csp";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { OG_LOCALE, isLocale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dictionary";
import { SITE } from "@/lib/site";
import { cardOf } from "@/lib/site-content/build";
import { findProject, getGatedContent } from "@/lib/site-content/server";
import type { ProjectCard } from "@/lib/site-content/types";
import { hasWorkAccess, readGrants } from "@/lib/site-content/work-access";
import { caseStudyLd, serializeLd } from "@/lib/structured-data";
import { neighbourOf, type Project } from "@/lib/work-types";
import { CaseStudy } from "@/components/case-study/case-study";
import { LockedCaseStudy } from "@/components/work/locked-case-study";

/** Where the chapter bar sticks below the floating header slot (10px offset + 60px slot + 10px gap). */
const PAGE_STICK_TOP_PX = 80;
/** A locked case study stays out of search engines, whoever is looking. */
const NOT_INDEXED: Metadata["robots"] = { index: false, follow: false };

type Params = { locale: string; slug: string };

/* The route is rendered per request: the projects come from the published release, and a locked
   one depends on the visitor's unlock cookie. An unknown slug is a 404.
   No generateStaticParams here: a project published in the panel must open without a new build. */

/** The mark of a project's current password, or undefined when it has no lock. */
function lockMarkOf(locks: Readonly<Record<string, string>>, slug: string): string | undefined {
  return Object.hasOwn(locks, slug) ? locks[slug] : undefined;
}

/** Rendered per request: the page's Content-Security-Policy carries a nonce (proxy.ts). */
export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!isLocale(locale)) return {};
  const p = await findProject(slug);
  // An unknown slug renders the 404: its tab says so instead of falling back to the home title.
  if (!p) return { title: { absolute: `${getDict(locale).notFound.title} — ${SITE.name}` }, robots: { index: false, follow: true } };
  const { site, locks } = await getGatedContent();

  // Locked: only what the project card already shows, and no indexing. The SEO text is part of the case study.
  if (lockMarkOf(locks, p.slug) !== undefined) {
    return { title: p.title[locale], description: p.summary[locale], robots: NOT_INDEXED };
  }

  const path = `/${locale}/work/${p.slug}`;
  const title = p.seo.title[locale];
  const description = p.seo.description[locale];
  return {
    title,
    description,
    alternates: {
      canonical: path,
      languages: { en: `/en/work/${p.slug}`, tr: `/tr/work/${p.slug}`, "x-default": `/en/work/${p.slug}` },
    },
    openGraph: {
      type: "article",
      url: path,
      siteName: site.name,
      title: `${title} | ${site.name}`,
      description,
      locale: OG_LOCALE[locale],
      authors: [site.name],
    },
    twitter: { card: "summary_large_image", title: `${title} | ${site.name}`, description },
  };
}

export default async function CaseStudyPage({ params }: { params: Promise<Params> }) {
  const { locale, slug } = await params;
  if (!isLocale(locale)) notFound();
  const p = await findProject(slug);
  if (!p) notFound();
  const content = await getGatedContent();

  // Locked and not unlocked by this visitor: the locked view gets the card, never the project.
  if (!(await hasWorkAccess(p.slug, lockMarkOf(content.locks, p.slug)))) {
    return <LockedCaseStudy card={cardOf(p, true)} locale={locale} />;
  }

  // The cards that close the case study show a lock only where this visitor would still be asked for a password.
  const grants = await readGrants();
  const toCard = (project: Project): ProjectCard => {
    const mark = lockMarkOf(content.locks, project.slug);
    return cardOf(project, mark !== undefined && grants[project.slug] !== mark);
  };
  const previous = neighbourOf(content.projects, p.slug, -1);
  const next = neighbourOf(content.projects, p.slug, 1);
  const nonce = (await headers()).get(NONCE_HEADER) ?? undefined;

  return (
    <>
      <script
        nonce={nonce}
        type="application/ld+json"
        // Built on the server from the published content; serializeLd escapes "<".
        dangerouslySetInnerHTML={{ __html: serializeLd(caseStudyLd(p, locale, content.site)) }}
      />
      <CaseStudy
        project={p}
        locale={locale}
        headingLevel={1}
        variant="page"
        stickTop={PAGE_STICK_TOP_PX}
        previous={previous ? toCard(previous) : undefined}
        next={next ? toCard(next) : undefined}
        site={content.site}
      />
    </>
  );
}
