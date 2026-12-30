"use client";

import { useId, useMemo, useState, type FormEvent, type KeyboardEvent } from "react";
import { faCircleCheck, faMagnifyingGlass, faPlus } from "@fortawesome/free-solid-svg-icons";
import { CHAPTER_LABEL } from "@/lib/case-study/sections";
import { usePanel } from "@/components/panel/shell/panel-context";
import { Button } from "@/components/panel/ui/button";
import { cx } from "@/components/panel/ui/cx";
import { Badge } from "@/components/panel/ui/display";
import { TextField } from "@/components/panel/ui/form";
import { Icon } from "@/components/panel/ui/icon";
import { Dialog } from "@/components/panel/ui/overlay";
import { fill } from "@/lib/cms/i18n";
import { SECTION_PICKER, TEMPLATE_DESCRIPTIONS } from "@/lib/cms/i18n/section-templates";
import { templateById, type TemplateId } from "@/lib/cms/section-templates";
import { chapterOf, filterCounts, groupTemplates, type TemplateFilter, type TemplateOption } from "./section-picker-model";
import { SectionSkeleton } from "./section-skeleton";

export interface SectionPickerProps {
  open: boolean;
  templates: TemplateOption[];
  /** Templates the project already has a section of (shown with a badge; adding another is still allowed). */
  used: ReadonlySet<TemplateId>;
  onClose: () => void;
  onPick: (template: TemplateId) => void;
}

/** "Bölüm ekle": pick a section template from drawings of each one, then add it at the end of the list. */
export function SectionPicker({ open, templates, used, onClose, onPick }: SectionPickerProps) {
  const { t, lang } = usePanel();
  const w = SECTION_PICKER[lang];
  const formId = useId();
  const radioName = useId();
  const [filter, setFilter] = useState<TemplateFilter>("all");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<TemplateId | null>(null);

  const counts = useMemo(() => filterCounts(templates), [templates]);
  const groups = useMemo(() => groupTemplates(templates, filter, query), [templates, filter, query]);
  const shown = groups.reduce((total, group) => total + group.items.length, 0);
  // only a card still on screen counts as chosen: a chip or a search that hides it also drops it from the footer and the add button
  const chosen = groups.flatMap((group) => group.items).find((option) => option.id === selected);
  const chosenLabel = chosen ? templateById(chosen.id)?.label : undefined;
  const chips: TemplateFilter[] = ["all", ...(counts.ux > 0 ? (["ux"] as const) : []), ...(Object.keys(CHAPTER_LABEL) as TemplateFilter[]).filter((chapter) => counts[chapter] > 0)];

  const close = (): void => {
    setFilter("all");
    setQuery("");
    setSelected(null);
    onClose();
  };

  const add = (template: TemplateId): void => {
    onPick(template);
    close();
  };

  const submit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    if (chosen) add(chosen.id);
  };

  const submitOnEnter = (event: KeyboardEvent<HTMLInputElement>, template: TemplateId): void => {
    if (event.key !== "Enter") return;
    event.preventDefault();
    add(template);
  };

  return (
    <Dialog
      open={open}
      onClose={close}
      title={w.title}
      description={w.description}
      closeLabel={t.actions.close}
      size="xl"
      footer={
        <>
          <div className="mr-auto hidden min-w-0 flex-1 self-center sm:block" aria-live="polite">
            <p className="truncate text-label-sm text-text-strong-950">{chosen ? fill(w.selected, { name: chosen.title[lang] }) : w.noneSelected}</p>
            <p className="truncate text-paragraph-xs text-text-sub-600">
              {chosen
                ? fill(chosenLabel ? w.selectedHintLabel : w.selectedHint, { chapter: CHAPTER_LABEL[chapterOf(chosen.type)][lang], label: chosenLabel?.[lang] ?? "" })
                : w.noneSelectedHint}
            </p>
          </div>
          <Button onClick={close}>{t.actions.cancel}</Button>
          <Button variant="primary" type="submit" form={formId} icon={faPlus} disabled={!chosen}>
            {w.confirm}
          </Button>
        </>
      }
    >
      <form id={formId} onSubmit={submit} className="flex flex-col gap-5">
        <div className="sticky -top-4 z-10 -mx-5 -mt-4 flex flex-col-reverse gap-2 bg-bg-white-0 px-5 pt-4 pb-3 md:flex-row md:items-start md:gap-3">
          {/* phones: one row of chips that scrolls sideways; wider screens: the chips wrap, so none hides behind the search box */}
          <div role="group" aria-label={w.title} className="-mx-1 flex min-w-0 flex-1 gap-0.5 overflow-x-auto px-1 [scrollbar-width:none] md:flex-wrap md:gap-y-1 md:overflow-visible">
            {chips.map((chip) => {
              const isActive = filter === chip;
              return (
                <button
                  key={chip}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => setFilter(chip)}
                  className={cx(
                    "flex h-8 shrink-0 items-center gap-1.5 rounded-8 border px-2 text-label-sm whitespace-nowrap transition-ui",
                    isActive ? "border-stroke-soft-200 bg-bg-weak-50 text-text-strong-950" : "border-transparent text-text-sub-600 hover:bg-bg-weak-50 hover:text-text-strong-950",
                  )}
                >
                  {chip === "all" ? w.all : chip === "ux" ? w.ux : CHAPTER_LABEL[chip][lang]}
                  <span className="text-paragraph-xs text-text-soft-400 tabular-nums">{counts[chip]}</span>
                </button>
              );
            })}
          </div>
          <TextField
            label={w.search}
            hideLabel
            type="search"
            icon={faMagnifyingGlass}
            placeholder={w.search}
            value={query}
            onChange={setQuery}
            fieldClassName="w-full shrink-0 md:w-44"
          />
        </div>

        <p className="sr-only" role="status">
          {fill(w.results, { count: shown })}
        </p>

        {groups.length === 0 ? <p className="py-10 text-center text-paragraph-sm text-text-sub-600">{w.noResults}</p> : null}

        {groups.map((group) => (
          <fieldset key={group.chapter} className="flex flex-col gap-2.5">
            <legend className="mb-2.5 text-subheading-xs text-text-soft-400 uppercase">{CHAPTER_LABEL[group.chapter][lang]}</legend>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {group.items.map((option) => {
                const isChecked = selected === option.id;
                return (
                  <label
                    key={option.id}
                    onDoubleClick={() => add(option.id)}
                    className={cx(
                      "group relative flex cursor-pointer flex-col gap-2.5 rounded-16 border bg-bg-white-0 p-1.5 pb-3 transition-ui has-[:focus-visible]:shadow-[var(--focus-ring)]",
                      isChecked
                        ? "border-primary-base shadow-[0_0_0_1px_var(--color-primary-base),0_0_0_5px_var(--color-primary-alpha-16)]"
                        : "border-stroke-soft-200 hover:border-stroke-sub-300 hover:shadow-regular-sm",
                    )}
                  >
                    {/* `relative` on the card keeps this hidden radio inside it: otherwise focusing it scrolls the whole dialog */}
                    <input
                      type="radio"
                      name={radioName}
                      value={option.id}
                      checked={isChecked}
                      onChange={() => setSelected(option.id)}
                      onKeyDown={(event) => submitOnEnter(event, option.id)}
                      className="sr-only"
                    />
                    <span className="relative">
                      <SectionSkeleton template={option.id} />
                      {isChecked ? (
                        <span className="absolute top-2.5 right-2.5 grid size-5.5 place-items-center rounded-full bg-bg-white-0 text-primary-base" aria-hidden>
                          <Icon icon={faCircleCheck} size={20} />
                        </span>
                      ) : null}
                    </span>
                    <span className="flex flex-col gap-0.5 px-1.5">
                      <span className="flex items-center gap-2">
                        <span className="min-w-0 flex-1 truncate text-label-sm text-text-strong-950">{option.title[lang]}</span>
                        {option.ux ? <Badge tone="primary">{w.uxBadge}</Badge> : null}
                        {used.has(option.id) ? <Badge>{w.used}</Badge> : null}
                      </span>
                      <span className="text-paragraph-xs text-text-sub-600">{TEMPLATE_DESCRIPTIONS[option.id][lang]}</span>
                    </span>
                  </label>
                );
              })}
            </div>
          </fieldset>
        ))}
      </form>
    </Dialog>
  );
}
