import Link from "next/link";
import { NAV, sectionHref, socialsOf } from "@/lib/site";
import { inPageOrder } from "@/lib/home-order";
import type { Locale } from "@/lib/i18n/config";
import { getSiteContent, getSiteDict } from "@/lib/site-content/server";
import { SocialIcon, SOCIAL_BRAND } from "@/components/ui/social-icon";
import { IconArrowUp } from "@/components/ui/icons";
import { FooterWordmark } from "@/components/layout/footer-wordmark";

const YEAR = 2027;

export async function Footer({ locale }: { locale: Locale }) {
  const [t, { site, order }] = await Promise.all([getSiteDict(locale), getSiteContent()]);

  return (
    // Bleeds out of the shell's frame padding so the wordmark can run edge to edge and sit on the bottom edge.
    <footer className="relative -mx-[var(--frame)] -mb-[var(--frame)] overflow-hidden text-fg">
      <div className="contain frame pt-16 sm:pt-20">
        <div className="grid grid-cols-6 gap-x-[var(--gutter)] gap-y-6 lg:grid-cols-12">
          {/* 2 × 2 on phones, a single row from sm up */}
          <nav aria-label={t.footer.navigate} className="col-span-6 lg:col-span-8">
            <ul className="grid grid-cols-2 gap-x-[var(--gutter)] sm:flex sm:flex-wrap sm:gap-x-7">
              {inPageOrder(NAV, order).map((id) => (
                <li key={id}>
                  <Link
                    href={sectionHref(locale, id)}
                    className="link-underline inline-flex min-h-11 items-center text-lg font-medium tracking-tight sm:text-base sm:font-normal"
                  >
                    {t.nav[id]}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <ul aria-label={t.footer.elsewhere} className="col-span-6 flex gap-2 lg:col-span-4 lg:justify-end">
            {socialsOf(site).map((s) => (
              <li key={s.key}>
                <a
                  href={s.href}
                  aria-label={`${s.label[locale]}${s.external ? ` ${t.footer.newTab}` : ""}`}
                  style={{ ["--brand" as string]: SOCIAL_BRAND[s.key] }}
                  className="grid h-11 w-11 place-items-center rounded-full bg-surface text-fg transition-[color,transform] duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] hover:text-[var(--brand)] active:scale-90"
                  {...(s.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                >
                  <SocialIcon name={s.key} className="h-[18px] w-[18px]" />
                </a>
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-8 flex items-center justify-between gap-3 border-t border-line-ink pt-2 text-sm text-fog-ink sm:mt-12">
          <span>
            © {YEAR} {site.name}
          </span>
          <Link href={`/${locale}#top`} className="inline-flex min-h-11 items-center gap-1.5 transition-colors hover:text-fg">
            {t.footer.top}
            <IconArrowUp className="h-4 w-4" />
          </Link>
        </div>
      </div>

      <FooterWordmark text={site.name} />
    </footer>
  );
}
