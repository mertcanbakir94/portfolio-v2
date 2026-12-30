import type { Metadata } from "next";
import type { ComponentType } from "react";
import { notFound } from "next/navigation";
import type { MovableSectionId } from "@/lib/home-order";
import { OG_LOCALE, isLocale, type Locale } from "@/lib/i18n/config";
import { getPrerenderContent, getSiteContent } from "@/lib/site-content/server";
import { homeLd, serializeLd } from "@/lib/structured-data";
import { Hero } from "@/components/sections/hero";
import { Work } from "@/components/sections/work";
import { Approach } from "@/components/sections/approach";
import { Experience } from "@/components/sections/experience";
import { Roots } from "@/components/sections/roots";
import { Capabilities } from "@/components/sections/capabilities";
import { Photos } from "@/components/sections/photos";
import { Contact } from "@/components/sections/contact";
import { ProjectSheetProvider } from "@/components/work/project-sheet";

type Params = { locale: string };

/** What the panel can move ("Anasayfa"); the hero always opens the page. */
const SECTIONS: Record<MovableSectionId, ComponentType<{ locale: Locale }>> = {
  work: Work,
  experience: Experience,
  roots: Roots,
  caps: Capabilities,
  approach: Approach,
  photos: Photos,
  contact: Contact,
};

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const { site } = await getSiteContent();
  const title = site.seoTitle[locale];
  const description = site.description[locale];
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: `/${locale}`, languages: { en: "/en", tr: "/tr", "x-default": "/en" } },
    openGraph: { type: "profile", url: `/${locale}`, siteName: site.name, title, description, locale: OG_LOCALE[locale] },
    twitter: { card: "summary_large_image", title, description },
  };
}

/*
 * Prerendered: visitors get the page from the CDN, without waiting for a server or the database. It is made
 * again when the panel publishes or changes a password, and at least hourly (lib/site-content/server.ts).
 * Reading the request here (headers, cookies, searchParams) would undo that; "error" fails the build instead.
 */
export const dynamic = "error";
export const revalidate = 3600;

export default async function Home({ params }: { params: Promise<Params> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const { site, career, order } = await getPrerenderContent();

  return (
    <ProjectSheetProvider locale={locale}>
      <script
        type="application/ld+json"
        // Built on the server from the site identity (the owner's settings); serializeLd escapes "<".
        dangerouslySetInnerHTML={{ __html: serializeLd(homeLd(locale, site, career)) }}
      />
      <Hero locale={locale} />
      {order.map((id) => {
        const Section = SECTIONS[id];
        return <Section key={id} locale={locale} />;
      })}
    </ProjectSheetProvider>
  );
}
