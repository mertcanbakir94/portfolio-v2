import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { getDict } from "@/lib/i18n/dictionary";
import { GeistSans } from "geist/font/sans";
import { GeistMonoLazy } from "@/lib/fonts";
import "../globals.css";
import SmoothScroll from "@/components/providers/smooth-scroll";
import { ImageGuard } from "@/components/providers/image-guard";
import { SiteContentProvider } from "@/components/providers/site-content";
import { ZoomLock } from "@/components/providers/zoom-lock";
import { ThemeKeeper } from "@/components/providers/theme-keeper";
import { VisitCounter } from "@/components/providers/visit-counter";
import { Header } from "@/components/layout/header";
import { Footer } from "@/components/layout/footer";
import { robotsMeta } from "@/lib/site";
import { THEME_SCRIPT } from "@/lib/theme";
import { LOCKED_VIEWPORT } from "@/lib/viewport";
import { getPublicSiteContent, getSiteContent } from "@/lib/site-content/server";
import { LOCALES, OG_LOCALE, isLocale } from "@/lib/i18n/config";

type Props = { children: React.ReactNode; params: Promise<{ locale: string }> };

// No `dynamicParams = false` here: Next applies it to every segment below, and case-study slugs now
// come from the published release, not from a build-time list. An unknown locale still gets a 404
// from the isLocale check in the layout.

export function generateStaticParams(): { locale: string }[] {
  return LOCALES.map((locale) => ({ locale }));
}

/** Site-wide defaults. Each page sets its own title, description, canonical and Open Graph. */
export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const { site } = await getSiteContent();
  return {
    metadataBase: new URL(site.url),
    title: { default: site.seoTitle[locale], template: `%s | ${site.name}` },
    description: site.description[locale],
    applicationName: site.name,
    authors: [{ name: site.name, url: site.url }],
    creator: site.name,
    formatDetection: { email: false, telephone: false, address: false },
    // noindex, nofollow while the panel keeps the site out of search engines
    robots: robotsMeta(site.indexable),
    openGraph: { siteName: site.name, locale: OG_LOCALE[locale], alternateLocale: Object.values(OG_LOCALE).filter((l) => l !== OG_LOCALE[locale]) },
  };
}

/*
 * viewportFit "cover": the page is drawn under the iOS status bar from the first paint, so content
 * shows through it (and the black menu / the sheet cover it) without waiting for a scroll.
 * No theme-color: it made Safari paint a solid bar until the first scroll.
 * Everything fixed at the top is pushed down by --safe-top (env(safe-area-inset-top), 0 off iOS).
 */
export const viewport: Viewport = { ...LOCKED_VIEWPORT, viewportFit: "cover" };

export default async function LocaleLayout({ children, params }: Props) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  // The client-safe part of the content (no case studies): what client components read through the provider.
  const content = await getPublicSiteContent();

  return (
    // suppressHydrationWarning: the script below sets data-theme on <html> before React takes over
    <html lang={locale} className={`${GeistSans.variable} ${GeistMonoLazy.variable}`} suppressHydrationWarning>
      <head>
        {/* a constant of ours (lib/theme.ts), allowed by its hash in the Content-Security-Policy */}
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body>
        <ThemeKeeper />
        <SiteContentProvider value={content}>
          <ImageGuard />
          <ZoomLock />
          <div className="noise-fixed" aria-hidden />
          {/* first stop of the Tab order: jumps past the header straight to the page's content */}
          <a
            href="#main"
            className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-full focus:bg-solid focus:px-5 focus:py-3 focus:text-sm focus:font-medium focus:text-on-solid focus:outline-2 focus:outline-offset-2 focus:outline-accent"
          >
            {getDict(locale).header.skip}
          </a>
          <SmoothScroll>
            <Header locale={locale} />
            <div id="top" className="shell">
              <main id="main" tabIndex={-1} className="flex flex-col gap-[var(--frame)] outline-none">
                {children}
              </main>
              <Footer locale={locale} />
            </div>
          </SmoothScroll>
        </SiteContentProvider>
        <VisitCounter />
      </body>
    </html>
  );
}
