import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getDict } from "@/lib/i18n/dictionary";
import { isLocale } from "@/lib/i18n/config";
import { SITE } from "@/lib/site";

/** Rendered per request: the page's Content-Security-Policy carries a nonce (proxy.ts). */
export const dynamic = "force-dynamic";

/** The tab says what happened, not the home page's title; the page is never indexed. */
export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  return { title: { absolute: `${getDict(locale).notFound.title} — ${SITE.name}` }, robots: { index: false, follow: true } };
}

/** Any unknown path under /en or /tr renders the localized 404. */
export default function CatchAll() {
  notFound();
}
