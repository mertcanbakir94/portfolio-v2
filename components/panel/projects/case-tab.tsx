"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import { faLayerGroup } from "@fortawesome/free-solid-svg-icons";
import type { SectionType } from "@/lib/case-study/types";
import { usePanel } from "@/components/panel/shell/panel-context";
import { EmptyState } from "@/components/panel/ui/display";
import { PROJECTS } from "@/lib/cms/i18n/projects";
import { duplicateSection, insertAt, newSection, removeAt, reorderByKeys, replaceAt, type OverviewDraft } from "@/lib/cms/projects-editor";
import type { Localized, SectionRecord } from "@/lib/cms/schema";
import { starterBlocks } from "@/lib/cms/section-starters";
import { templateById, type TemplateId } from "@/lib/cms/section-templates";
import { SectionForm } from "./section-form";
import { SectionList } from "./section-list";
import type { EditorOptions, FieldErrorLookup, MediaOption } from "./types";
import { useUploadGuard } from "./upload-guard";

/** From this width up the list and the form sit side by side (Tailwind's `xl`). */
const SIDE_BY_SIDE_QUERY = "(min-width: 1280px)";

export interface CaseTabProps {
  sections: SectionRecord[];
  /** Name of the page layout ("bands"), when the project sets one. */
  layout?: string;
  selectedIndex: number;
  options: EditorOptions;
  media: MediaOption[];
  errorAt: FieldErrorLookup;
  onSelect: (index: number) => void;
  /** `isStructural` is true when sections were added, removed or moved (their indexes changed). */
  onChange: (sections: SectionRecord[], isStructural: boolean) => void;
  /** The project's overview: on a "bands" page the first visible "role" section is shown as the overview band and edits it too. */
  overview: OverviewDraft;
  onOverviewChange: (overview: OverviewDraft) => void;
}

/** "Vaka çalışması": the section list on the left, the selected section on the right. */
export function CaseTab({ sections, layout, selectedIndex, options, media, errorAt, onSelect, onChange, overview, onOverviewChange }: CaseTabProps) {
  const { lang } = usePanel();
  const c = PROJECTS[lang].editor.case;
  const uploads = useUploadGuard();
  const formRef = useRef<HTMLDivElement>(null);
  const keyCount = useRef(sections.length);
  /** Sections have no id of their own, so each gets a key for as long as this tab is open. */
  const [keys, setKeys] = useState(() => sections.map((_, index) => `section-${index}`));

  const freshKey = (): string => {
    keyCount.current += 1;
    return `section-${keyCount.current}`;
  };

  if (keys.length !== sections.length) {
    // The list was replaced from outside with a different length: start over with new keys.
    setKeys(sections.map((_, index) => `section-reset-${sections.length}-${index}`));
  }

  const typeTitles = useMemo(() => new Map(options.sectionTypes.map((option) => [option.type, option.title])), [options.sectionTypes]);
  const typeTitle = useCallback((type: SectionType): Localized => typeTitles.get(type) ?? { en: type, tr: type }, [typeTitles]);

  const open = (index: number): void => {
    onSelect(index);
    // Beside the list the form only has to come back when its top was scrolled past; stacked, it is below the list.
    const isBeside = window.matchMedia(SIDE_BY_SIDE_QUERY).matches;
    if (isBeside && (formRef.current?.getBoundingClientRect().top ?? 0) >= 0) return;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    requestAnimationFrame(() => formRef.current?.scrollIntoView({ block: "start", behavior: reduceMotion ? "auto" : "smooth" }));
  };

  const select = (index: number): void => (index === selectedIndex ? open(index) : uploads.ask(() => open(index)));

  const reorder = (nextKeys: string[]): void => {
    const selectedKey = keys[selectedIndex];
    setKeys(nextKeys);
    onChange(reorderByKeys(sections, keys, nextKeys), true);
    onSelect(Math.max(0, nextKeys.indexOf(selectedKey)));
  };

  const add = (id: TemplateId): void => uploads.ask(() => addNow(id));

  const addNow = (id: TemplateId): void => {
    const template = templateById(id);
    if (!template) return;
    setKeys([...keys, freshKey()]);
    // The template's blank blocks (and, for a variant, its label) come with it, so the form already shows what its drawing promised.
    const section = { ...newSection(template.type, sections), ...(template.label ? { tag: { ...template.label } } : {}), blocks: starterBlocks(id) };
    onChange([...sections, section], true);
    open(sections.length);
  };

  const duplicate = (index: number): void => uploads.ask(() => duplicateNow(index));

  const duplicateNow = (index: number): void => {
    setKeys(insertAt(keys, index + 1, freshKey()));
    onChange(insertAt(sections, index + 1, duplicateSection(sections[index], sections)), true);
    onSelect(index + 1);
  };

  const remove = (index: number): void => {
    setKeys(removeAt(keys, index));
    onChange(removeAt(sections, index), true);
    onSelect(Math.max(0, Math.min(index, sections.length - 2)));
  };

  const selected = sections[selectedIndex];
  const overviewIndex = layout === "bands" ? sections.findIndex((section) => section.type === "role" && !section.hidden) : -1;
  const isOverviewSection = selected !== undefined && selectedIndex === overviewIndex;

  return (
    <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[360px_minmax(0,1fr)]">
      <SectionList
        sections={sections}
        keys={keys}
        selectedIndex={selectedIndex}
        layout={layout}
        sectionTypes={options.sectionTypes}
        typeTitle={typeTitle}
        onSelect={select}
        onReorder={reorder}
        onAdd={add}
      />
      <div ref={formRef} className="min-w-0 scroll-mt-[var(--panel-sticky-top)]">
        {selected ? (
          <SectionForm
            key={keys[selectedIndex]}
            section={selected}
            index={selectedIndex}
            typeTitle={typeTitle(selected.type)}
            options={options}
            media={media}
            errorAt={errorAt}
            onChange={(section) => onChange(replaceAt(sections, selectedIndex, section), false)}
            onDuplicate={() => duplicate(selectedIndex)}
            onDelete={() => remove(selectedIndex)}
            overview={isOverviewSection ? overview : undefined}
            onOverviewChange={isOverviewSection ? onOverviewChange : undefined}
          />
        ) : (
          <EmptyState icon={faLayerGroup} title={c.empty.title} text={c.empty.text} />
        )}
      </div>
    </div>
  );
}
