import { ImageResponse } from "next/og";
import { hostOf } from "@/lib/site";
import { DEFAULT_LOCALE, isLocale } from "@/lib/i18n/config";
import { findProject, getSiteContent } from "@/lib/site-content/server";
import { INDUSTRY_LABEL } from "@/lib/work-types";
import { OG_SIZE, OG_TYPE, OgCard, ogFonts } from "@/lib/og";

export const alt = "UX/UI case study";
export const size = OG_SIZE;
export const contentType = OG_TYPE;

/**
 * The card shows only what a project card shows (title, industry, company, cover colours),
 * so it is the same for a locked project: nothing from the case study is drawn.
 */
export default async function Image({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { locale: raw, slug } = await params;
  const locale = isLocale(raw) ? raw : DEFAULT_LOCALE;
  const [p, { site }] = await Promise.all([findProject(slug), getSiteContent()]);
  const kicker = p
    ? `${locale === "tr" ? "UX/UI vaka çalışması" : "UX/UI case study"} · ${INDUSTRY_LABEL[p.industry][locale]} · ${p.company}`
    : site.role[locale];

  return new ImageResponse(
    <OgCard
      field={p?.cover.field ?? "#0a0a0a"}
      ink={p?.cover.ink ?? "#ffffff"}
      kicker={kicker}
      title={p?.title[locale] ?? site.name}
      footer={site.name}
      host={hostOf(site.url)}
    />,
    { ...OG_SIZE, fonts: await ogFonts() },
  );
}
