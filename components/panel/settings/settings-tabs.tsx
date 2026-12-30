"use client";

import { usePanel } from "@/components/panel/shell/panel-context";
import { TextLink } from "@/components/panel/ui/display";
import { SelectField, TextField } from "@/components/panel/ui/form";
import { CONTENT_LOCALES, LocalizedText } from "@/components/panel/ui/localized";
import { fieldMessage } from "@/lib/cms/i18n/common";
import { SETTINGS } from "@/lib/cms/i18n/settings";
import type { CmsLocale, Localized } from "@/lib/cms/schema";
import type { SettingsTab } from "./model";
import type { SettingsTabProps } from "./seo-tab";
import { SettingsRow } from "./settings-row";

type LocalizedField = "role" | "location" | "currentTitle";

const LOCALIZED_FIELDS: readonly LocalizedField[] = ["role", "location", "currentTitle"];
const ADDRESS_PLACEHOLDER = "https://";

/** "Genel": who the site belongs to. */
export function GeneralTab({ draft, errors, onChange }: SettingsTabProps) {
  const { t, lang } = usePanel();
  const s = SETTINGS[lang].general;
  const message = (path: string): string | undefined => fieldMessage(t, errors[path]);

  return (
    <>
      <SettingsRow title={s.name.title} help={s.name.help}>
        <TextField label={s.name.label} required autoComplete="name" value={draft.name} onChange={(name) => onChange({ name })} error={message("name")} />
      </SettingsRow>
      <SettingsRow title={s.email.title} help={s.email.help}>
        <TextField
          type="email"
          inputMode="email"
          autoComplete="email"
          label={s.email.label}
          required
          value={draft.email}
          onChange={(email) => onChange({ email })}
          error={message("email")}
        />
      </SettingsRow>
      {LOCALIZED_FIELDS.map((field) => (
        <SettingsRow key={field} title={s[field].title} help={s[field].help}>
          <LocalizedText
            label={t.langs}
            value={draft[field]}
            onChange={(value: Localized) => onChange({ [field]: value })}
            errors={{ tr: message(`${field}.tr`), en: message(`${field}.en`) }}
          />
        </SettingsRow>
      ))}
    </>
  );
}

/** "Sosyal": profile links, and the contact email (edited on "Genel"). */
export function SocialTab({ draft, errors, onChange, onOpenTab }: SettingsTabProps & { onOpenTab: (tab: SettingsTab) => void }) {
  const { t, lang } = usePanel();
  const s = SETTINGS[lang].social;
  const message = (path: string): string | undefined => fieldMessage(t, errors[path]);

  return (
    <>
      {(["linkedin", "dribbble"] as const).map((network) => (
        <SettingsRow key={network} title={s[network].title} help={s[network].help}>
          <TextField
            type="url"
            inputMode="url"
            label={s[network].label}
            placeholder={ADDRESS_PLACEHOLDER}
            value={draft.socials[network]}
            onChange={(value) => onChange({ socials: { ...draft.socials, [network]: value } })}
            error={message(`socials.${network}`)}
          />
        </SettingsRow>
      ))}
      <SettingsRow title={s.email.title} help={s.email.help}>
        <TextField type="email" label={s.email.label} readOnly value={draft.email} onChange={() => undefined} />
        <button
          type="button"
          onClick={() => onOpenTab("general")}
          className="self-start rounded-4 text-label-sm text-text-sub-600 underline underline-offset-2 transition-ui hover:text-text-strong-950"
        >
          {s.email.change}
        </button>
      </SettingsRow>
    </>
  );
}

/** "Diller": the language the site opens in when the visitor's is unknown. */
export function LanguagesTab({ draft, errors, onChange }: SettingsTabProps) {
  const { t, lang } = usePanel();
  const s = SETTINGS[lang].languages;
  // English first: it is the site's fallback language.
  const options = [...CONTENT_LOCALES].reverse().map((locale) => ({ value: locale, label: t.langs[locale] }));

  return (
    <>
      <SettingsRow title={s.default.title} help={s.default.help}>
        <SelectField
          label={s.default.label}
          value={draft.locales.default}
          options={options}
          onChange={(value) => onChange({ locales: { default: value as CmsLocale } })}
          error={fieldMessage(t, errors["locales.default"])}
          fieldClassName="max-w-80"
        />
      </SettingsRow>
      <SettingsRow title={s.note.title} help={s.note.help}>
        <p className="text-paragraph-sm text-text-sub-600">{s.note.text}</p>
        <TextLink href="/translations" className="self-start">
          {t.nav.translations}
        </TextLink>
      </SettingsRow>
    </>
  );
}
