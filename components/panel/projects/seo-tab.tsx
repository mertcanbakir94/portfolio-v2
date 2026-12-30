"use client";

import { useState } from "react";
import { usePanel } from "@/components/panel/shell/panel-context";
import { Card, Segmented } from "@/components/panel/ui/display";
import { CONTENT_LOCALES, LocaleColumns, LocalizedText, localeCompleteness } from "@/components/panel/ui/localized";
import { FIELD_HINTS, FIELD_LABELS, PROJECTS } from "@/lib/cms/i18n/projects";
import type { CmsLocale, ProjectRecord } from "@/lib/cms/schema";
import type { EditorOptions, FieldErrorLookup } from "./types";

const CARD_CLASS = "flex flex-col gap-5 p-5";
const HEADING_CLASS = "text-label-md text-text-strong-950";
const GLANCE_FIELDS = ["challenge", "approach", "outcome"] as const;

function hostOf(url: string): string {
  try {
    return new URL(url).host;
  } catch {
    return url;
  }
}

interface SearchPreviewProps {
  record: ProjectRecord;
  siteUrl: string;
  /** Added after the page title by the site: "Tovivu | Mert Can Bakır". */
  siteName: string;
}

/** Roughly how the page shows up in a search result, in the chosen language. */
function SearchPreview({ record, siteUrl, siteName }: SearchPreviewProps) {
  const { t, lang } = usePanel();
  const x = PROJECTS[lang].editor.seo;
  const [locale, setLocale] = useState<CmsLocale>("tr");
  const title = record.seo.title[locale].trim();
  const description = record.seo.description[locale].trim();

  return (
    <Card className="flex flex-col gap-4 p-5 xl:sticky xl:top-[var(--panel-sticky-top)]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className={HEADING_CLASS}>{x.preview}</h2>
        <Segmented
          size="sm"
          label={x.previewLang}
          value={locale}
          onChange={setLocale}
          options={CONTENT_LOCALES.map((value) => ({ value, label: value.toUpperCase() }))}
        />
      </div>
      <div className="flex flex-col gap-1 rounded-12 border border-stroke-soft-200 p-4" lang={locale} aria-label={`${x.preview}: ${t.langs[locale]}`} role="group">
        <p className="truncate text-paragraph-xs text-text-sub-600">
          {hostOf(siteUrl)} › {locale} › work › {record.slug}
        </p>
        <p className={title ? "line-clamp-1 text-label-md text-information-dark" : "text-label-md text-text-soft-400"}>{title ? `${title} | ${siteName}` : x.emptyTitle}</p>
        <p className={description ? "line-clamp-2 text-paragraph-sm text-text-sub-600" : "text-paragraph-sm text-text-soft-400"}>{description || x.emptyDescription}</p>
      </div>
      <p className="text-paragraph-xs text-text-sub-600">{x.previewNote}</p>
    </Card>
  );
}

export interface SeoTabProps {
  record: ProjectRecord;
  limits: EditorOptions["limits"];
  siteUrl: string;
  siteName: string;
  errorAt: FieldErrorLookup;
  onChange: (record: ProjectRecord) => void;
}

/** "SEO": the page title and description for search engines, and the three "at a glance" answers. */
export function SeoTab({ record, limits, siteUrl, siteName, errorAt, onChange }: SeoTabProps) {
  const { lang } = usePanel();
  const x = PROJECTS[lang].editor.seo;
  const { seo, glance } = record;

  return (
    <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
      <div className="flex min-w-0 flex-col gap-6">
        <Card className={CARD_CLASS}>
          <h2 className={HEADING_CLASS}>{x.search}</h2>
          <LocaleColumns complete={localeCompleteness([seo.title, seo.description])} />
          <LocalizedText
            label={FIELD_LABELS.seoTitle}
            value={seo.title}
            onChange={(title) => onChange({ ...record, seo: { ...seo, title } })}
            hint={FIELD_HINTS.seoTitle}
            errors={{ tr: errorAt("seo.title.tr"), en: errorAt("seo.title.en") }}
            limit={limits.seoTitle}
          />
          <LocalizedText
            label={FIELD_LABELS.seoDescription}
            value={seo.description}
            onChange={(description) => onChange({ ...record, seo: { ...seo, description } })}
            errors={{ tr: errorAt("seo.description.tr"), en: errorAt("seo.description.en") }}
            limit={limits.seoDescription}
            multiline
            rows={3}
          />
        </Card>

        <Card className={CARD_CLASS}>
          <div className="flex flex-col gap-1">
            <h2 className={HEADING_CLASS}>{x.glance}</h2>
            <p className="text-paragraph-sm text-text-sub-600">{x.glanceHint}</p>
          </div>
          <LocaleColumns complete={localeCompleteness([glance.challenge, glance.approach, glance.outcome])} />
          {GLANCE_FIELDS.map((field) => (
            <LocalizedText
              key={field}
              label={FIELD_LABELS[field]}
              value={glance[field]}
              onChange={(value) => onChange({ ...record, glance: { ...glance, [field]: value } })}
              errors={{ tr: errorAt(`glance.${field}.tr`), en: errorAt(`glance.${field}.en`) }}
              multiline
              rows={3}
            />
          ))}
        </Card>
      </div>
      <SearchPreview record={record} siteUrl={siteUrl} siteName={siteName} />
    </div>
  );
}
