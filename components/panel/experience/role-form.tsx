"use client";

import { useRef, type FormEvent } from "react";
import { faCalendar, faTrashCan } from "@fortawesome/free-regular-svg-icons";
import { faCheck, faChevronDown, faFolderOpen, faLink } from "@fortawesome/free-solid-svg-icons";
import { localizedErrors, type FieldErrors } from "@/components/panel/home/editing";
import { usePanel } from "@/components/panel/shell/panel-context";
import { Button } from "@/components/panel/ui/button";
import { Checkbox, TextField } from "@/components/panel/ui/form";
import { LocaleColumns, LocalizedText, localeCompleteness } from "@/components/panel/ui/localized";
import { Menu } from "@/components/panel/ui/overlay";
import { TagInput } from "@/components/panel/ui/tag-input";
import { fill } from "@/lib/cms/i18n";
import { fieldMessage } from "@/lib/cms/i18n/common";
import { EXPERIENCE, ROLE_FIELD_LABELS } from "@/lib/cms/i18n/experience";
import type { RoleRecord } from "@/lib/cms/schema";
import { isYearMonth, linkableEntries, projectChoices, projectLabel, withLink, type ProjectOption } from "./role-model";

/** For browsers that show <input type="month"> as a plain text field: the value is typed as "2025-09". */
const MONTH_PATTERN = "\\d{4}-(0[1-9]|1[0-2])";
/** The field has its own calendar icon on the left; the browser's glyph on the right is hidden but still opens the picker. */
const MONTH_FIELD = "[&_input::-webkit-calendar-picker-indicator]:cursor-pointer [&_input::-webkit-calendar-picker-indicator]:opacity-0";
const SUMMARY_ROWS = 4;

export interface RoleFormProps {
  role: RoleRecord;
  errors: FieldErrors;
  /** A role that is not stored yet: no delete, and "Vazgeç" removes the card. */
  isNew: boolean;
  isDirty: boolean;
  isSaving: boolean;
  /** Any action of the screen is running. */
  isBusy: boolean;
  summaryLimit: number;
  selectedLimit: number;
  /** The panel's projects in panel order: chips show their names, and published ones can be picked from a list. */
  projects: readonly ProjectOption[];
  /** `path` names the field that changed ("title", "end"), so its error message can be cleared. */
  onChange: (role: RoleRecord, path: string) => void;
  onSave: () => void;
  onDiscard: () => void;
  onDelete?: () => void;
}

type FieldsProps = Pick<RoleFormProps, "role" | "errors" | "onChange">;

/** Company, start, end and "still here". While the role is current the end field is off and `end` is null. */
function RoleDates({ role, errors, onChange }: FieldsProps) {
  const { t, lang } = usePanel();
  const s = EXPERIENCE[lang];
  const lastEnd = useRef(role.end ?? "");
  const isCurrent = role.end === null;
  const month = { type: "month", icon: faCalendar, placeholder: s.fields.monthPlaceholder, pattern: MONTH_PATTERN, fieldClassName: MONTH_FIELD } as const;

  const setCurrent = (checked: boolean): void => {
    if (role.end !== null) lastEnd.current = role.end;
    onChange({ ...role, end: checked ? null : lastEnd.current }, "end");
  };

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-[minmax(0,1fr)_200px_200px_auto]">
      <TextField
        label={s.fields.company}
        required
        value={role.company}
        onChange={(company) => onChange({ ...role, company }, "company")}
        error={fieldMessage(t, errors.company)}
        autoComplete="organization"
        fieldClassName="sm:col-span-2 xl:col-span-1"
      />
      <TextField {...month} label={s.fields.start} value={role.start} onChange={(start) => onChange({ ...role, start }, "start")} error={fieldMessage(t, errors.start)} />
      {isCurrent ? (
        <TextField key="present" label={s.fields.end} icon={faCalendar} value={s.present} onChange={() => undefined} disabled />
      ) : (
        <TextField
          key="end"
          {...month}
          label={s.fields.end}
          value={role.end ?? ""}
          min={isYearMonth(role.start) ? role.start : undefined}
          onChange={(end) => onChange({ ...role, end }, "end")}
          error={fieldMessage(t, errors.end)}
        />
      )}
      <Checkbox label={s.fields.current} checked={isCurrent} onChange={setCurrent} className="sm:col-span-2 xl:col-span-1 xl:mt-6.5 xl:h-10" />
    </div>
  );
}

/**
 * Chips for the role's projects. "+" takes any name; "Projelerinden seç" adds a published project's slug,
 * which the site turns into a link to its case study. Chips show a panel project's name, not its slug.
 */
function SelectedProjects({ role, errors, onChange, max, projects }: FieldsProps & { max: number; projects: readonly ProjectOption[] }) {
  const { t, lang } = usePanel();
  const s = EXPERIENCE[lang];
  const hasError = Object.keys(errors).some((key) => key === "selected" || key.startsWith("selected."));
  const choices = projectChoices(projects, role.selected, lang);
  const canPick = role.selected.length < max && choices.some((choice) => !choice.isAdded);
  const picker = canPick ? (
    <Menu
      label={s.fields.pickProject}
      text={s.fields.pickProject}
      icon={faFolderOpen}
      iconRight={faChevronDown}
      variant="stroke"
      align="start"
      items={choices.map((choice) => ({
        id: choice.slug,
        label: choice.label,
        icon: choice.isAdded ? faCheck : faLink,
        disabled: choice.isAdded,
        onSelect: () => onChange({ ...role, selected: [...role.selected, choice.slug] }, "selected"),
      }))}
    />
  ) : null;
  return (
    <div className="flex flex-col gap-1.5">
      <TagInput
        label={s.fields.selected}
        values={role.selected}
        onChange={(selected) => onChange({ ...role, selected }, "selected")}
        addLabel={s.fields.addProject}
        removeLabel={(name) => fill(s.fields.removeProject, { name })}
        hint={s.fields.selectedHint}
        max={max}
        formatValue={(value) => projectLabel(value, projects, lang)}
        actions={picker}
      />
      {hasError ? (
        <p role="alert" className="text-paragraph-xs text-error-text">
          {t.fields.invalid}
        </p>
      ) : null}
    </div>
  );
}

/**
 * "Proje linkleri": the public page of each chip that has no case study. A chip with a link opens it on the
 * site; one left empty is a plain label. Chips of published projects link to their case study instead.
 */
function ProjectLinks({ role, errors, onChange, projects }: FieldsProps & { projects: readonly ProjectOption[] }) {
  const { t, lang } = usePanel();
  const s = EXPERIENCE[lang];
  const entries = linkableEntries(role.selected, projects);
  if (entries.length === 0) return null;
  return (
    <fieldset className="flex flex-col gap-3">
      <legend className="text-label-sm text-text-strong-950">{s.fields.links}</legend>
      <p className="-mt-1 text-paragraph-xs text-text-sub-600">{s.fields.linksHint}</p>
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {entries.map((entry) => (
          <TextField
            key={entry}
            label={projectLabel(entry, projects, lang)}
            type="url"
            inputMode="url"
            icon={faLink}
            placeholder="https://"
            value={role.links?.[entry] ?? ""}
            onChange={(href) => onChange(withLink(role, entry, href.trim()), `links.${entry}`)}
            error={fieldMessage(t, errors[`links.${entry}`])}
          />
        ))}
      </div>
    </fieldset>
  );
}

/** The open part of a role card. Enter in a one-line field saves, like "Rolü kaydet". */
export function RoleForm({ role, errors, isNew, isDirty, isSaving, isBusy, summaryLimit, selectedLimit, projects, onChange, onSave, onDiscard, onDelete }: RoleFormProps) {
  const { t, lang } = usePanel();
  const s = EXPERIENCE[lang];
  const messageFor = (key: string | undefined): string | undefined => fieldMessage(t, key);
  const hasNothingToSave = !isNew && !isDirty;

  const onSubmit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    onSave();
  };

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-col gap-5" data-save-shortcut>
      <LocaleColumns complete={localeCompleteness([role.title, role.summary])} />
      <LocalizedText label={ROLE_FIELD_LABELS.title} required value={role.title} onChange={(title) => onChange({ ...role, title }, "title")} errors={localizedErrors(errors, "title", messageFor)} />
      <RoleDates role={role} errors={errors} onChange={onChange} />
      <LocalizedText
        label={ROLE_FIELD_LABELS.summary}
        multiline
        rows={SUMMARY_ROWS}
        limit={summaryLimit}
        value={role.summary}
        onChange={(summary) => onChange({ ...role, summary }, "summary")}
        errors={localizedErrors(errors, "summary", messageFor)}
      />
      <SelectedProjects role={role} errors={errors} onChange={onChange} max={selectedLimit} projects={projects} />
      <ProjectLinks role={role} errors={errors} onChange={onChange} projects={projects} />
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-stroke-soft-200 pt-4">
        {onDelete ? (
          <Button variant="dangerGhost" icon={faTrashCan} disabled={isBusy} onClick={onDelete}>
            {s.delete}
          </Button>
        ) : (
          <span />
        )}
        <div className="flex flex-wrap gap-3">
          <Button variant="stroke" disabled={isBusy || hasNothingToSave} onClick={onDiscard}>
            {t.actions.cancel}
          </Button>
          <Button type="submit" variant="neutral" loading={isSaving} disabled={isBusy || hasNothingToSave}>
            {s.save}
          </Button>
        </div>
      </div>
    </form>
  );
}
