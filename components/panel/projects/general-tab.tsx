"use client";

import { usePanel } from "@/components/panel/shell/panel-context";
import { Card } from "@/components/panel/ui/display";
import { ComboboxField } from "@/components/panel/ui/combobox";
import { Switch, TextField } from "@/components/panel/ui/form";
import { LocaleColumns, LocalizedTags, LocalizedText, localeCompleteness } from "@/components/panel/ui/localized";
import { TagInput } from "@/components/panel/ui/tag-input";
import { fill } from "@/lib/cms/i18n";
import { FIELD_HINTS, FIELD_LABELS, LIST_LABELS, PROJECTS } from "@/lib/cms/i18n/projects";
import { liveLinkDraft, setField, setLiveLink, setPlainListField, setTextField } from "@/lib/cms/projects-editor";
import { LIMITS, type Localized, type ProjectRecord } from "@/lib/cms/schema";
import { DataField } from "./block-editor";
import { industryChoices } from "./industry-options";
import type { FieldErrorLookup, IndustryOption } from "./types";

/** The schema allows 40 entries per list. */
const MAX_LIST_ITEMS = 40;
const EMPTY_TEXT: Localized = { en: "", tr: "" };
/** Shapes of a new row while a list is still empty. */
const STAT_TEMPLATE = { value: "", label: EMPTY_TEXT };
const PERSON_TEMPLATE = { name: "", href: "" };

/** A list stored only while it holds something, so an emptied list leaves the site's default (no strip, no tags). */
function setList(record: ProjectRecord, key: "stats" | "people", value: unknown): ProjectRecord {
  return setField(record, key, Array.isArray(value) && value.length > 0 ? value : undefined);
}
const CARD_CLASS = "flex flex-col gap-5 p-5";
const HEADING_CLASS = "text-label-md text-text-strong-950";

export interface GeneralTabProps {
  record: ProjectRecord;
  onChange: (record: ProjectRecord) => void;
  errorAt: FieldErrorLookup;
  industries: IndustryOption[];
}

/** "Genel": what the project is called, where it lives, and the copy of its card and header. */
export function GeneralTab({ record, onChange, errorAt, industries }: GeneralTabProps) {
  const { lang, t } = usePanel();
  const g = PROJECTS[lang].editor.general;
  const period = record.period ?? EMPTY_TEXT;
  const team = record.team ?? EMPTY_TEXT;
  const live = liveLinkDraft(record);
  const scope = record.scope ?? EMPTY_TEXT;
  const note = record.note ?? EMPTY_TEXT;
  const tools = record.tools ?? [];
  const toolsError = errorAt("tools") ?? tools.map((_, index) => errorAt(`tools.${index}`)).find(Boolean);
  const isPublished = record.status === "published";
  // the rows of these lists show no messages of their own: the first one goes under the list's heading
  const listError = (key: "stats" | "people", fields: readonly string[], count: number): string | undefined =>
    [key, ...Array.from({ length: count }, (_, index) => fields.map((field) => `${key}.${index}.${field}`)).flat()].map(errorAt).find(Boolean);
  const statsError = listError("stats", ["value", "label.tr", "label.en"], LIMITS.stats);
  const peopleError = listError("people", ["name", "href"], LIMITS.people);

  return (
    <div className="flex flex-col gap-6">
      <Card className={CARD_CLASS}>
        <h2 className={HEADING_CLASS}>{g.basics}</h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <TextField
            label={g.slug}
            value={record.slug}
            onChange={(slug) => onChange({ ...record, slug })}
            error={errorAt("slug")}
            hint={fill(g.slugHint, { slug: record.slug })}
            spellCheck={false}
            autoCapitalize="none"
            autoComplete="off"
            required
          />
          <TextField label={g.company} value={record.company} onChange={(company) => onChange({ ...record, company })} error={errorAt("company")} />
          <ComboboxField
            label={g.industry}
            value={record.industry}
            onChange={(value) => onChange({ ...record, industry: industries.find((option) => option.id === value)?.id ?? record.industry })}
            options={industryChoices(industries, lang)}
            searchPlaceholder={t.picker.search}
            clearLabel={t.picker.clear}
            emptyText={t.picker.empty}
            error={errorAt("industry")}
          />
          <div className="flex flex-col justify-end gap-1.5">
            <Switch label={g.status} checked={isPublished} onChange={(checked) => onChange({ ...record, status: checked ? "published" : "archived" })} className="min-h-10" />
            <p className="text-paragraph-xs text-text-sub-600">{isPublished ? g.statusPublished : g.statusArchived}</p>
          </div>
        </div>
      </Card>

      <Card className={CARD_CLASS}>
        <h2 className={HEADING_CLASS}>{g.texts}</h2>
        <LocaleColumns complete={localeCompleteness([record.title, record.period, record.role, record.team, record.summary])} />
        <LocalizedText
          label={FIELD_LABELS.title}
          value={record.title}
          onChange={(title) => onChange({ ...record, title })}
          errors={{ tr: errorAt("title.tr"), en: errorAt("title.en") }}
          required
        />
        <LocalizedText
          label={FIELD_LABELS.period}
          value={period}
          onChange={(value) => onChange(setTextField(record, "period", value))}
          hint={FIELD_HINTS.period}
          errors={{ tr: errorAt("period.tr"), en: errorAt("period.en") }}
        />
        <LocalizedText label={FIELD_LABELS.role} value={record.role} onChange={(role) => onChange({ ...record, role })} errors={{ tr: errorAt("role.tr"), en: errorAt("role.en") }} />
        <LocalizedText
          label={FIELD_LABELS.team}
          value={team}
          onChange={(value) => onChange(setTextField(record, "team", value))}
          errors={{ tr: errorAt("team.tr"), en: errorAt("team.en") }}
        />
        <LocalizedText
          label={FIELD_LABELS.summary}
          value={record.summary}
          onChange={(summary) => onChange({ ...record, summary })}
          hint={FIELD_HINTS.summary}
          errors={{ tr: errorAt("summary.tr"), en: errorAt("summary.en") }}
          multiline
          rows={3}
        />
      </Card>

      <Card className={CARD_CLASS}>
        <div className="flex flex-col gap-1">
          <h2 className={HEADING_CLASS}>{g.caseFacts}</h2>
          <p className="text-paragraph-xs text-text-sub-600">{g.caseFactsHint}</p>
        </div>
        <LocaleColumns complete={localeCompleteness([record.live?.label, record.scope, record.note])} />
        <TextField
          label={g.liveHref}
          type="url"
          value={live.href}
          onChange={(href) => onChange(setLiveLink(record, { ...live, href }))}
          error={errorAt("live.href")}
          hint={g.liveHrefHint}
          placeholder={g.liveHrefPlaceholder}
          inputMode="url"
          spellCheck={false}
          autoCapitalize="none"
          autoComplete="off"
        />
        <LocalizedText
          label={FIELD_LABELS.liveLabel}
          value={live.label}
          onChange={(label) => onChange(setLiveLink(record, { ...live, label }))}
          hint={FIELD_HINTS.liveLabel}
          errors={{ tr: errorAt("live.label.tr"), en: errorAt("live.label.en") }}
        />
        <LocalizedText
          label={FIELD_LABELS.scope}
          value={scope}
          onChange={(value) => onChange(setTextField(record, "scope", value))}
          hint={FIELD_HINTS.scope}
          errors={{ tr: errorAt("scope.tr"), en: errorAt("scope.en") }}
        />
        <TagInput
          label={g.tools}
          values={tools}
          onChange={(values) => onChange(setPlainListField(record, "tools", values))}
          addLabel={g.toolsAdd}
          removeLabel={(name) => fill(g.toolsRemove, { name })}
          placeholder={g.toolsPlaceholder}
          hint={toolsError ?? g.toolsHint}
          max={LIMITS.tools}
        />
        <LocalizedText
          label={FIELD_LABELS.note}
          value={note}
          onChange={(value) => onChange(setTextField(record, "note", value))}
          hint={FIELD_HINTS.note}
          errors={{ tr: errorAt("note.tr"), en: errorAt("note.en") }}
          multiline
          rows={2}
        />
        <div className="flex flex-col gap-3">
          <div className="flex flex-col gap-1">
            <h3 className="text-label-sm text-text-strong-950">{g.people}</h3>
            <p className="text-paragraph-xs text-text-sub-600">{peopleError ?? g.peopleHint}</p>
          </div>
          <DataField name="people" value={record.people ?? []} template={PERSON_TEMPLATE} max={LIMITS.people} onChange={(value) => onChange(setList(record, "people", value))} />
        </div>
      </Card>

      <Card className={CARD_CLASS}>
        <div className="flex flex-col gap-1">
          <h2 className={HEADING_CLASS}>{g.stats}</h2>
          <p className="text-paragraph-xs text-text-sub-600">{statsError ?? g.statsHint}</p>
        </div>
        <DataField name="stats" value={record.stats ?? []} template={STAT_TEMPLATE} max={LIMITS.stats} onChange={(value) => onChange(setList(record, "stats", value))} />
      </Card>

      <Card className={CARD_CLASS}>
        <h2 className={HEADING_CLASS}>{g.lists}</h2>
        <LocalizedTags
          label={FIELD_LABELS.platforms}
          value={record.platforms}
          onChange={(platforms) => onChange({ ...record, platforms })}
          addLabel={LIST_LABELS.platforms.add}
          removeLabel={LIST_LABELS.platforms.remove}
          max={MAX_LIST_ITEMS}
        />
        <LocalizedTags
          label={FIELD_LABELS.tags}
          value={record.tags}
          onChange={(tags) => onChange({ ...record, tags })}
          addLabel={LIST_LABELS.tags.add}
          removeLabel={LIST_LABELS.tags.remove}
          max={MAX_LIST_ITEMS}
        />
      </Card>
    </div>
  );
}
