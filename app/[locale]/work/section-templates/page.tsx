import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isLocale } from "@/lib/i18n/config";
import type { ProjectTheme } from "@/lib/case-study/types";
import { CHAPTER_LABEL, SECTION_META } from "@/lib/case-study/sections";
import { SECTION_TEMPLATE_SAMPLES } from "@/lib/case-study/section-template-samples";
import { TEMPLATE_DESCRIPTIONS } from "@/lib/cms/i18n/section-templates";
import { SECTION_TEMPLATES } from "@/lib/cms/section-templates";
import { SectionBandPreview } from "@/components/case-study/bands";

/**
 * Development-only preview of the panel's section templates: each one as the band it becomes on a
 * case study, filled with example content (lib/case-study/section-template-samples.ts). Turkish only.
 * 404 in production. The bands carry `data-template` so a capture can take one frame per template.
 */
export const metadata: Metadata = {
  title: "Bölüm şablonları · önizleme",
  robots: { index: false, follow: false },
};

/** A neutral example theme: navy brand, the site's Ember as the accent. */
const PREVIEW_THEME: ProjectTheme = { brand: "#14213D", brandInk: "#ffffff", accent: "#FF5A1F", accentInk: "#0a0a0a" };

/** Rendered per request: the page's Content-Security-Policy carries a nonce (proxy.ts). */
export const dynamic = "force-dynamic";

export default async function SectionTemplatesPreview({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (process.env.NODE_ENV === "production" || !isLocale(locale) || locale !== "tr") notFound();

  return (
    <main className="flex flex-col gap-16 pt-28 pb-24">
      <header className="contain flex flex-col gap-3">
        <h1 className="text-3xl font-semibold tracking-tight">Bölüm şablonları</h1>
        <p className="max-w-[70ch] text-fog-ink">
          Paneldeki {SECTION_TEMPLATES.length} şablonun sitede göründüğü hâl. İçerik örnektir: hayali bir randevu uygulaması. Görseller yer tutucudur.
        </p>
      </header>
      {SECTION_TEMPLATES.map((template) => {
        const chapter = CHAPTER_LABEL[SECTION_META[template.type].chapter].tr;
        const name = template.label?.tr ?? SECTION_META[template.type].title.tr;
        return (
          <section key={template.id} data-template={template.id} aria-label={name} className="flex flex-col gap-4">
            <div className="contain flex flex-wrap items-baseline gap-x-3 gap-y-1 border-t border-line-ink pt-4 text-sm">
              <span className="font-semibold">{name}</span>
              {template.ux ? <span className="rounded-full bg-accent/15 px-2 py-0.5 text-xs font-medium">UX yöntemi</span> : null}
              <span className="text-fog-ink">
                {chapter} · {TEMPLATE_DESCRIPTIONS[template.id].tr}
              </span>
            </div>
            <SectionBandPreview section={SECTION_TEMPLATE_SAMPLES[template.id]} theme={PREVIEW_THEME} locale={locale} />
          </section>
        );
      })}
    </main>
  );
}
