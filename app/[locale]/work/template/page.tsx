import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isLocale } from "@/lib/i18n/config";
import { TEMPLATE_PROJECT } from "@/lib/case-study/template-example";
import { getSiteContent } from "@/lib/site-content/server";
import { CaseStudy } from "@/components/case-study/case-study";

/**
 * Development-only preview of the default case-study template with every
 * section and block filled with example content. 404 in production.
 */
export const metadata: Metadata = {
  title: "Case study template",
  robots: { index: false, follow: false },
};

/** Rendered per request: the page's Content-Security-Policy carries a nonce (proxy.ts). */
export const dynamic = "force-dynamic";

export default async function TemplatePreview({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (process.env.NODE_ENV === "production" || !isLocale(locale)) notFound();
  const { site } = await getSiteContent();

  return <CaseStudy project={TEMPLATE_PROJECT} locale={locale} headingLevel={1} variant="page" stickTop={80} site={site} isTemplate />;
}
