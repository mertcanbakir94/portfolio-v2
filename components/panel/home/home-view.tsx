"use client";

import { useMemo, useRef, useState, type FormEvent } from "react";
import { faFloppyDisk } from "@fortawesome/free-regular-svg-icons";
import { faLayerGroup } from "@fortawesome/free-solid-svg-icons";
import { saveHomeAction } from "@/app/panel/(app)/home/actions";
import { PageBody, PageHeader } from "@/components/panel/shell/page-header";
import { usePanel } from "@/components/panel/shell/panel-context";
import { Button, ButtonLink } from "@/components/panel/ui/button";
import { Badge } from "@/components/panel/ui/display";
import { useRunAction } from "@/components/panel/ui/toast";
import type { HomeSection } from "@/lib/cms/home-config";
import { HOME } from "@/lib/cms/i18n/home";
import type { HomeRecord, HomeSectionId } from "@/lib/cms/schema";
import { homeOrder } from "@/lib/home-order";
import { useUnsavedWarning, withoutErrors, type FieldErrors } from "./editing";
import { STATS_SECTION, STEPS_SECTION, isSameHome, sectionsWithErrors, setField, toDraft } from "./home-model";
import { SectionCard } from "./section-card";
import { SectionNav } from "./section-nav";
import { StatsCard } from "./stats-card";
import { StepsCard } from "./steps-card";
import { CareerCard } from "./career-card";
import { SaveShortcutTooltip } from "@/components/panel/ui/tooltip";

const FORM_ID = "home-form";

export interface HomeViewProps {
  home: HomeRecord;
  /** The stored version of `home`, sent back on save so a document changed elsewhere is not overwritten. */
  updatedAt: string;
  /** The sections and their fields (lib/cms/home-config.ts), passed down so the client bundle stays free of the content model. */
  sections: HomeSection[];
  /** The section named in the URL. */
  activeSection: HomeSectionId;
  siteUrl: string;
  statLimit: number;
  stepLimit: number;
  /** Most rows of a career list (awards, capability groups, languages). */
  careerLimit: number;
}

interface EditorState {
  /** The document as it is stored. */
  saved: HomeRecord;
  /** The stored version of `saved`. */
  version: string;
  /** The document with the edits made on this page. */
  draft: HomeRecord;
}

/**
 * "Anasayfa": one document, one save. Edits to every section stay in the draft while you move
 * between sections; "Kaydet" stores them all and the toast offers to bring the previous version back.
 */
export function HomeView({ home, updatedAt, sections, activeSection, siteUrl, statLimit, stepLimit, careerLimit }: HomeViewProps) {
  const { t, lang } = usePanel();
  const s = HOME[lang];
  const { pending, run } = useRunAction();
  const [{ saved, version, draft }, setEditor] = useState<EditorState>(() => {
    const initial = toDraft(home, sections);
    return { saved: initial, version: updatedAt, draft: initial };
  });
  const [errors, setErrors] = useState<FieldErrors>({});
  /** Counts saves, so "Geri al" works only from the toast of the latest one. */
  const saveCount = useRef(0);
  const isDirty = useMemo(() => !isSameHome(draft, saved), [draft, saved]);
  const invalidSections = useMemo(() => sectionsWithErrors(errors), [errors]);
  useUnsavedWarning(isDirty);

  const section = sections.find((entry) => entry.id === activeSection) ?? sections[0];

  /** Apply an edit and drop the error messages of the part that was edited. */
  const edit = (next: HomeRecord, path: string): void => {
    setEditor((current) => ({ ...current, draft: next }));
    setErrors((current) => withoutErrors(current, path));
  };

  /**
   * "Geri al": store the version from before a save again. Edits made since that save stay in the draft.
   * `openedAt` is the version that save stored: when the document changed elsewhere since, nothing is overwritten.
   */
  const restore = (previous: HomeRecord, openedAt: string, saveNumber: number): void => {
    if (saveCount.current !== saveNumber) return; // a later save replaced this one; its own toast undoes it
    saveCount.current += 1;
    run(() => saveHomeAction(previous, openedAt), {
      success: s.restored,
      onSuccess: ({ record, updatedAt: stored }) => {
        const next = toDraft(record, sections);
        setEditor((current) => ({ saved: next, version: stored, draft: isSameHome(current.draft, current.saved) ? next : current.draft }));
        setErrors({});
      },
    });
  };

  const save = (): void => {
    if (!isDirty || pending) return;
    const submitted = draft;
    const previous = saved;
    saveCount.current += 1;
    const saveNumber = saveCount.current;
    let storedVersion = version;
    run(() => saveHomeAction(submitted, version), {
      successAction: { label: t.actions.undo, onAction: () => restore(previous, storedVersion, saveNumber) },
      onSuccess: ({ record, updatedAt: stored }) => {
        storedVersion = stored;
        const next = toDraft(record, sections);
        setEditor((current) => ({ saved: next, version: stored, draft: current.draft === submitted ? next : current.draft })); // keep what was typed while saving
        setErrors({});
      },
      onFailure: (failure) => setErrors(failure.fieldErrors ?? {}),
    });
  };

  const onSubmit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    save();
  };

  return (
    <>
      <PageHeader
        icon={faLayerGroup}
        title={s.title}
        description={s.description}
        actions={
          <>
            <span role="status" className="sr-only">
              {isDirty ? t.status.unsaved : ""}
            </span>
            {isDirty ? (
              <span aria-hidden>
                <Badge tone="warning" dot>
                  {t.status.unsaved}
                </Badge>
              </span>
            ) : null}
            <ButtonLink href={siteUrl} external externalNote={t.chrome.opensInNewTab}>
              {t.actions.viewOnSite}
            </ButtonLink>
            <SaveShortcutTooltip label={t.shortcuts.save}>
              <Button type="submit" form={FORM_ID} variant="primary" icon={faFloppyDisk} loading={pending} disabled={!isDirty} aria-keyshortcuts="Meta+S Control+S">
                {pending ? t.actions.saving : t.actions.save}
              </Button>
            </SaveShortcutTooltip>
          </>
        }
      />
      <PageBody>
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-[240px_minmax(0,1fr)]">
          <SectionNav
            sections={sections}
            order={homeOrder(draft.order)}
            active={section.id}
            invalid={invalidSections}
            strings={s.sections}
            onReorder={(order) => edit({ ...draft, order }, "order")}
          />
          <form id={FORM_ID} noValidate onSubmit={onSubmit} className="flex min-w-0 flex-col gap-6" data-save-shortcut>
            <SectionCard
              key={section.id}
              section={section}
              values={draft.sections[section.id]}
              errors={errors}
              onChange={(key, value) => edit(setField(draft, section.id, key, value), `sections.${section.id}.${key}`)}
            />
            {section.id === STATS_SECTION ? (
              <StatsCard stats={draft.stats} limit={statLimit} errors={errors} onChange={(stats) => edit({ ...draft, stats }, "stats")} />
            ) : null}
            {section.id === STEPS_SECTION ? (
              <StepsCard steps={draft.approachSteps} limit={stepLimit} errors={errors} onChange={(approachSteps) => edit({ ...draft, approachSteps }, "approachSteps")} />
            ) : null}
            {draft.career && (section.id === "roots" || section.id === "caps") ? (
              <CareerCard key={`career-${section.id}`} part={section.id} career={draft.career} limit={careerLimit} errors={errors} onChange={(career) => edit({ ...draft, career }, "career")} />
            ) : null}
          </form>
        </div>
      </PageBody>
    </>
  );
}
