"use client";

import { faGlobe } from "@fortawesome/free-solid-svg-icons";
import { usePanel } from "@/components/panel/shell/panel-context";
import { Switch, TextField } from "@/components/panel/ui/form";
import { CONTENT_LOCALES, LocalizedText } from "@/components/panel/ui/localized";
import { TagInput } from "@/components/panel/ui/tag-input";
import { fill } from "@/lib/cms/i18n";
import { fieldMessage } from "@/lib/cms/i18n/common";
import { SETTINGS, type SettingsStrings } from "@/lib/cms/i18n/settings";
import type { SettingsRecord } from "@/lib/cms/schema";
import type { FieldErrors } from "./model";
import { SearchPreview } from "./search-preview";
import { SettingsRow } from "./settings-row";

/** Soft limits of the search texts and the cap on topics, from the content schema. */
export interface SeoLimits {
  title: number;
  description: number;
  topics: number;
}

export interface SettingsTabProps {
  draft: SettingsRecord;
  errors: FieldErrors;
  /** Merge a change into the draft. */
  onChange: (change: Partial<SettingsRecord>) => void;
}

/** "60 / 60 karakter", and how far past the limit the text is: the state is said in words, not by colour. */
function counterText(s: SettingsStrings["seo"], count: number, limit: number): string {
  const counter = fill(s.counter, { count, limit });
  return count > limit ? `${counter} · ${fill(s.over, { count: count - limit })}` : counter;
}

export function SeoTab({ draft, errors, onChange, limits }: SettingsTabProps & { limits: SeoLimits }) {
  const { t, lang } = usePanel();
  const s = SETTINGS[lang].seo;
  const message = (path: string): string | undefined => fieldMessage(t, errors[path]);
  const topicsError = fieldMessage(t, Object.entries(errors).find(([path]) => path.startsWith("knowsAbout"))?.[1]);

  return (
    <>
      <SettingsRow title={s.title.title} help={s.title.help}>
        {CONTENT_LOCALES.map((locale) => (
          <TextField
            key={locale}
            label={t.langs[locale]}
            lang={locale}
            value={draft.seoTitle[locale]}
            onChange={(value) => onChange({ seoTitle: { ...draft.seoTitle, [locale]: value } })}
            hint={counterText(s, draft.seoTitle[locale].length, limits.title)}
            error={message(`seoTitle.${locale}`)}
          />
        ))}
      </SettingsRow>

      <SettingsRow title={s.description.title} help={s.description.help}>
        <LocalizedText
          label={t.langs}
          value={draft.description}
          onChange={(description) => onChange({ description })}
          multiline
          rows={4}
          limit={limits.description}
          errors={{ tr: message("description.tr"), en: message("description.en") }}
        />
      </SettingsRow>

      <SettingsRow title={s.preview.title} help={s.preview.help}>
        <SearchPreview
          label={s.preview.label}
          siteName={draft.name}
          url={draft.url}
          locale={lang}
          title={draft.seoTitle[lang]}
          description={draft.description[lang]}
          titleLimit={limits.title}
          descriptionLimit={limits.description}
          emptyText={s.preview.empty}
        />
      </SettingsRow>

      <SettingsRow title={s.address.title} help={s.address.help}>
        <TextField
          type="url"
          inputMode="url"
          autoComplete="url"
          label={s.address.label}
          icon={faGlobe}
          required
          value={draft.url}
          onChange={(url) => onChange({ url })}
          error={message("url")}
        />
        <div className="flex flex-col gap-1">
          <Switch label={s.address.indexable} checked={draft.indexable} onChange={(indexable) => onChange({ indexable })} />
          {draft.indexable ? null : <p className="text-paragraph-xs text-text-sub-600">{s.address.notIndexable}</p>}
        </div>
      </SettingsRow>

      <SettingsRow title={s.topics.title} help={s.topics.help}>
        <TagInput
          label={s.topics.title}
          hideLabel
          values={draft.knowsAbout}
          onChange={(knowsAbout) => onChange({ knowsAbout })}
          addLabel={s.topics.add}
          removeLabel={(name) => fill(s.topics.remove, { name })}
          placeholder={s.topics.placeholder}
          max={limits.topics}
        />
        {topicsError ? (
          <p role="alert" className="text-paragraph-xs text-error-text">
            {topicsError}
          </p>
        ) : null}
      </SettingsRow>
    </>
  );
}
