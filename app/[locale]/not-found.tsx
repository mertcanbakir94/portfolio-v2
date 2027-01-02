"use client";

import { opticalMargin } from "@/lib/optical-margin";
import { usePathname } from "next/navigation";
import { DEFAULT_LOCALE, isLocale } from "@/lib/i18n/config";
import { useSiteDict } from "@/components/providers/site-content";
import { Pill } from "@/components/ui/pill";

export default function NotFound() {
  const seg = usePathname()?.split("/")[1];
  const locale = isLocale(seg) ? seg : DEFAULT_LOCALE;
  const t = useSiteDict(locale).notFound;

  return (
    <section aria-labelledby="nf-title" data-surface="dark" className="panel grain hero-h relative flex flex-col items-start justify-end bg-panel text-white frame pb-12">
      <h1 id="nf-title" className="display text-hero font-semibold" style={opticalMargin("404")}>
        404<span className="text-accent">.</span>
      </h1>
      <p className="mt-4 max-w-md text-lead text-white/80">{t.lead}</p>
      <div className="mt-8 flex flex-wrap gap-3">
        <Pill tone="light" href={`/${locale}#work`}>
          {t.work}
        </Pill>
        <Pill tone="outline" href={`/${locale}`} className="text-white">
          {t.home}
        </Pill>
      </div>
    </section>
  );
}
