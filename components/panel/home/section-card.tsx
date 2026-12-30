"use client";

import { usePanel } from "@/components/panel/shell/panel-context";
import { Card, CardHeader } from "@/components/panel/ui/display";
import { LocaleColumns, LocalizedText, localeCompleteness } from "@/components/panel/ui/localized";
import type { HomeSection } from "@/lib/cms/home-config";
import { fieldMessage } from "@/lib/cms/i18n/common";
import type { Localized } from "@/lib/cms/schema";
import { localizedErrors, type FieldErrors } from "./editing";
import { SECTION_ICONS } from "./section-nav";

export interface SectionCardProps {
  section: HomeSection;
  /** Field key → text in both languages. */
  values: Record<string, Localized>;
  errors: FieldErrors;
  onChange: (key: string, value: Localized) => void;
}

/** The copy of one home page section: its description and one two-language field per configured key. */
export function SectionCard({ section, values, errors, onChange }: SectionCardProps) {
  const { t, lang } = usePanel();
  const messageFor = (key: string | undefined): string | undefined => fieldMessage(t, key);
  return (
    <Card>
      <CardHeader icon={SECTION_ICONS[section.id]} title={section.label[lang]} />
      <div className="flex flex-col gap-5 p-4">
        <p className="text-paragraph-sm text-text-sub-600">{section.description[lang]}</p>
        <LocaleColumns complete={localeCompleteness(section.fields.map((field) => values[field.key]))} />
        {section.fields.map((field) => (
          <LocalizedText
            key={field.key}
            label={field.label}
            value={values[field.key]}
            onChange={(value) => onChange(field.key, value)}
            multiline={field.multiline}
            limit={field.limit}
            hint={field.hint}
            errors={localizedErrors(errors, `sections.${section.id}.${field.key}`, messageFor)}
          />
        ))}
      </div>
    </Card>
  );
}
