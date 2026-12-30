"use client";

import { useMemo, useState } from "react";
import { faChevronRight, faEyeSlash, faPlus } from "@fortawesome/free-solid-svg-icons";
import type { SectionType } from "@/lib/case-study/types";
import { usePanel } from "@/components/panel/shell/panel-context";
import { Button } from "@/components/panel/ui/button";
import { cx } from "@/components/panel/ui/cx";
import { Icon } from "@/components/panel/ui/icon";
import { SortableItem, SortableList } from "@/components/panel/ui/sortable";
import { fill } from "@/lib/cms/i18n";
import { PROJECTS } from "@/lib/cms/i18n/projects";
import { sectionName } from "@/lib/cms/projects-editor";
import type { Localized, SectionRecord } from "@/lib/cms/schema";
import { isTemplateUsed, templateById, type TemplateId } from "@/lib/cms/section-templates";
import { SectionPicker } from "./section-picker";
import { templateOptions, type TemplateOption } from "./section-picker-model";
import type { SectionTypeOption } from "./types";

/** The schema allows 60 sections per project. */
const MAX_SECTIONS = 60;
const NUMBER_WIDTH = 2;

export function sectionNumber(index: number): string {
  return String(index + 1).padStart(NUMBER_WIDTH, "0");
}

interface AddSectionProps {
  templates: TemplateOption[];
  used: ReadonlySet<TemplateId>;
  disabled: boolean;
  onAdd: (template: TemplateId) => void;
}

/** "Bölüm ekle": opens the template picker, then adds the chosen section at the end. */
function AddSection({ templates, used, disabled, onAdd }: AddSectionProps) {
  const { lang } = usePanel();
  const c = PROJECTS[lang].editor.case;
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <Button icon={faPlus} className="w-full" disabled={disabled} onClick={() => setIsOpen(true)}>
        {c.add}
      </Button>
      <SectionPicker open={isOpen} templates={templates} used={used} onClose={() => setIsOpen(false)} onPick={onAdd} />
    </>
  );
}

export interface SectionListProps {
  sections: SectionRecord[];
  /** One stable key per section, in the same order. */
  keys: string[];
  selectedIndex: number;
  /** Name of the page layout ("bands"), when the project sets one. */
  layout?: string;
  sectionTypes: SectionTypeOption[];
  typeTitle: (type: SectionType) => Localized;
  onSelect: (index: number) => void;
  onReorder: (keys: string[]) => void;
  onAdd: (template: TemplateId) => void;
}

/** The ordered sections of the case study: drag to reorder, click to edit. */
export function SectionList({ sections, keys, selectedIndex, layout, sectionTypes, typeTitle, onSelect, onReorder, onAdd }: SectionListProps) {
  const { lang } = usePanel();
  const c = PROJECTS[lang].editor.case;
  const templates = useMemo(() => templateOptions(sectionTypes), [sectionTypes]);
  const used = useMemo(
    () => new Set(templates.filter((option) => { const template = templateById(option.id); return template ? isTemplateUsed(template, sections) : false; }).map((option) => option.id)),
    [templates, sections],
  );
  const summary = layout ? fill(c.countLayout, { count: sections.length, layout }) : fill(c.count, { count: sections.length });

  return (
    <div className="flex min-w-0 flex-col gap-3">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-label-md text-text-strong-950">{c.sections}</h2>
        <p className="text-paragraph-xs text-text-sub-600">{summary}</p>
      </div>
      <SortableList ids={keys} onReorder={onReorder}>
        <ol className="flex flex-col gap-2">
          {sections.map((section, index) => {
            const isSelected = index === selectedIndex;
            const title = typeTitle(section.type);
            const name = sectionName(section, "tr", title);
            return (
              <SortableItem
                key={keys[index]}
                id={keys[index]}
                as="li"
                handleLabel={fill(c.dragHandle, { name })}
                className={cx(
                  "flex h-15 items-center gap-1 rounded-12 border bg-bg-white-0 pl-2 transition-colors duration-200",
                  isSelected ? "border-stroke-strong-950" : "border-stroke-soft-200 hover:border-stroke-sub-300",
                )}
              >
                {(handle) => (
                  <>
                    {handle}
                    <button
                      type="button"
                      aria-current={isSelected ? "true" : undefined}
                      onClick={() => onSelect(index)}
                      className="flex h-full min-w-0 flex-1 items-center gap-3 rounded-r-12 pr-3 pl-1 text-left"
                    >
                      <span className="font-mono text-paragraph-xs text-text-soft-400 tabular-nums" aria-hidden>
                        {sectionNumber(index)}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-label-sm text-text-strong-950" lang="tr">
                          {name}
                        </span>
                        <span className="block truncate text-paragraph-xs text-text-sub-600" lang="en">
                          EN · {sectionName(section, "en", title)}
                        </span>
                      </span>
                      {section.hidden ? <Icon icon={faEyeSlash} size={16} title={c.hidden} className="text-icon-soft-400" /> : null}
                      <Icon icon={faChevronRight} size={16} className="text-icon-soft-400" />
                    </button>
                  </>
                )}
              </SortableItem>
            );
          })}
        </ol>
      </SortableList>
      <AddSection templates={templates} used={used} disabled={sections.length >= MAX_SECTIONS} onAdd={onAdd} />
    </div>
  );
}
