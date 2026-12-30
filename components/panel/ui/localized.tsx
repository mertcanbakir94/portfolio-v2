"use client";

import { usePanel } from "@/components/panel/shell/panel-context";
import type { CmsLocale, Localized, LocalizedList } from "@/lib/cms/schema";
import { cx } from "./cx";
import { Badge } from "./display";
import { TextAreaField, TextField } from "./form";
import { TagInput } from "./tag-input";

/** Site content is edited side by side: Turkish on the left, English on the right. */
export const CONTENT_LOCALES: readonly CmsLocale[] = ["tr", "en"];

type PerLocale<T> = Record<CmsLocale, T>;

/** Whether every given field has text in each language (for the "Tamam" / "Eksik" badges). */
export function localeCompleteness(values: readonly (Localized | undefined)[]): PerLocale<boolean> {
  const used = values.filter((value): value is Localized => Boolean(value && (value.tr.trim() || value.en.trim())));
  return {
    tr: used.every((value) => value.tr.trim().length > 0),
    en: used.every((value) => value.en.trim().length > 0),
  };
}

/** Column headers above a group of localized fields: "TÜRKÇE [Tamam]" · "ENGLISH [Tamam]". */
export function LocaleColumns({ complete, className }: { complete: PerLocale<boolean>; className?: string }) {
  const { t } = usePanel();
  return (
    <div className={cx("hidden grid-cols-2 gap-4 md:grid", className)} aria-hidden>
      {CONTENT_LOCALES.map((locale) => (
        <div key={locale} className="flex items-center gap-2">
          <span className="text-subheading-xs text-text-soft-400 uppercase">{t.langs[locale]}</span>
          <Badge tone={complete[locale] ? "success" : "warning"}>{complete[locale] ? t.status.complete : t.status.missing}</Badge>
        </div>
      ))}
    </div>
  );
}

export interface LocalizedTextProps {
  /** Field label per language: the Turkish column is labelled in Turkish, the English one in English. */
  label: PerLocale<string>;
  value: Localized;
  onChange: (value: Localized) => void;
  multiline?: boolean;
  rows?: number;
  limit?: number;
  required?: boolean;
  hint?: Partial<PerLocale<string>>;
  /** Validation message per language. */
  errors?: Partial<PerLocale<string>>;
  /** Shown in an empty field: what the site prints in its place. */
  placeholder?: Partial<PerLocale<string>>;
  className?: string;
}

/** One piece of site copy in both languages, side by side (stacked on narrow screens). */
export function LocalizedText({ label, value, onChange, multiline = false, rows, limit, required, hint, errors, placeholder, className }: LocalizedTextProps) {
  return (
    <div className={cx("grid grid-cols-1 gap-4 md:grid-cols-2", className)}>
      {CONTENT_LOCALES.map((locale) => {
        const shared = {
          label: label[locale],
          value: value[locale],
          onChange: (next: string) => onChange({ ...value, [locale]: next }),
          lang: locale,
          limit,
          required,
          hint: hint?.[locale],
          error: errors?.[locale],
          placeholder: placeholder?.[locale],
        };
        return multiline ? <TextAreaField key={locale} rows={rows} {...shared} /> : <TextField key={locale} {...shared} />;
      })}
    </div>
  );
}

export interface LocalizedTagsProps {
  label: PerLocale<string>;
  value: LocalizedList;
  onChange: (value: LocalizedList) => void;
  addLabel: PerLocale<string>;
  removeLabel: PerLocale<(value: string) => string>;
  max?: number;
  className?: string;
}

/** Chips in both languages, side by side. */
export function LocalizedTags({ label, value, onChange, addLabel, removeLabel, max, className }: LocalizedTagsProps) {
  return (
    <div className={cx("grid grid-cols-1 gap-4 md:grid-cols-2", className)}>
      {CONTENT_LOCALES.map((locale) => (
        <TagInput
          key={locale}
          label={label[locale]}
          values={value[locale]}
          onChange={(next) => onChange({ ...value, [locale]: next })}
          addLabel={addLabel[locale]}
          removeLabel={removeLabel[locale]}
          max={max}
        />
      ))}
    </div>
  );
}
