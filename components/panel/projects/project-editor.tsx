"use client";

import { useEffect, useEffectEvent, useMemo, useState } from "react";
import { faFloppyDisk, faFolderOpen } from "@fortawesome/free-solid-svg-icons";
import { updateProjectAction, type SavedProject } from "@/app/panel/(app)/projects/actions";
import { PageBody, PageHeader } from "@/components/panel/shell/page-header";
import { usePanel } from "@/components/panel/shell/panel-context";
import { Button, ButtonLink } from "@/components/panel/ui/button";
import { TabPanel, Tabs } from "@/components/panel/ui/display";
import { useRunAction, useToast } from "@/components/panel/ui/toast";
import { formatRelative } from "@/lib/cms/format";
import { fill } from "@/lib/cms/i18n";
import { PROJECTS, projectFieldMessage } from "@/lib/cms/i18n/projects";
import { EDITOR_TABS, overviewDraft, sectionIndexOfField, setField, setOverview, tabOfField, validateDraft, type EditorTab, type FieldErrors } from "@/lib/cms/projects-editor";
import type { ProjectRecord, SectionRecord } from "@/lib/cms/schema";
import { CaseTab } from "./case-tab";
import { ProjectSlugContext } from "./clip-editor";
import { CoverTab } from "./cover-tab";
import { EditorStatusBar } from "./editor-status-bar";
import { GeneralTab } from "./general-tab";
import { LeaveGuard } from "./leave-guard";
import { UploadGuardProvider, useUploadGuard } from "./upload-guard";
import { PasswordCard } from "./password-card";
import { SeoTab } from "./seo-tab";
import type { EditorOptions, MediaOption, ProjectLockState } from "./types";
import { SaveShortcutTooltip } from "@/components/panel/ui/tooltip";

const TABS_ID = "project-editor";
const SECTION_ERROR_PREFIX = "sections.";
/** Language of the site page "Önizle" opens. */
const PREVIEW_LOCALE = "tr";

export interface ProjectEditorProps {
  id: string;
  project: ProjectRecord;
  updatedAt: string;
  /** The password lock on the case study, or null when it has none. It is not part of the record. */
  lock: ProjectLockState | null;
  /** Server time, so "Son kayıt" reads the same on the server and in the browser. */
  nowIso: string;
  siteUrl: string;
  siteName: string;
  /** The project's files from the Media page. */
  media: MediaOption[];
  options: EditorOptions;
  initialTab: EditorTab;
}

function withoutSectionErrors(errors: FieldErrors): FieldErrors {
  return Object.fromEntries(Object.entries(errors).filter(([path]) => !path.startsWith(SECTION_ERROR_PREFIX)));
}

/** Keep the open tab in the URL (?tab=) without asking the server for the page again. */
function writeTabToUrl(tab: EditorTab): void {
  const url = new URL(window.location.href);
  url.searchParams.set("tab", tab);
  window.history.replaceState(null, "", url);
}

/**
 * The project editor. The whole record lives here while it is edited and is saved in one
 * action; nothing reaches the server before "Kaydet".
 */
export function ProjectEditor(props: ProjectEditorProps) {
  return (
    <UploadGuardProvider>
      <Editor {...props} />
    </UploadGuardProvider>
  );
}

function Editor({ id, project, updatedAt, lock, nowIso, siteUrl, siteName, media, options, initialTab }: ProjectEditorProps) {
  const { t, lang } = usePanel();
  const s = PROJECTS[lang];
  const { pending, run } = useRunAction();
  const { toast } = useToast();
  const uploads = useUploadGuard();
  const [saved, setSaved] = useState<SavedProject>({ record: project, updatedAt });
  const [draft, setDraft] = useState(project);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [tab, setTab] = useState(initialTab);
  const [sectionIndex, setSectionIndex] = useState(0);
  const [now, setNow] = useState(nowIso);

  const savedJson = useMemo(() => JSON.stringify(saved.record), [saved.record]);
  const isDirty = useMemo(() => JSON.stringify(draft) !== savedJson, [draft, savedJson]);

  const changeTab = (next: EditorTab): void => {
    setTab(next);
    writeTabToUrl(next);
  };

  /** Show field errors and open the tab (and the section) of the first one. */
  const showErrors = (next: FieldErrors): void => {
    setErrors(next);
    const [first] = Object.keys(next);
    if (!first) return;
    changeTab(tabOfField(first));
    const index = sectionIndexOfField(first);
    if (index !== null) setSectionIndex(index);
  };

  const save = (): void => {
    if (!isDirty || pending) return;
    const problems = validateDraft(draft);
    if (Object.keys(problems).length > 0) {
      showErrors(problems);
      toast({ tone: "error", message: t.errors.validation });
      return;
    }
    const sent = draft;
    const openedAt = saved.updatedAt;
    run(() => updateProjectAction(id, sent, openedAt), {
      success: s.editor.saved,
      onSuccess: (data) => {
        setSaved(data);
        setDraft((current) => (current === sent ? data.record : current)); // edits made while saving stay
        setErrors({});
        setNow(new Date().toISOString());
      },
      onFailure: (failure) => showErrors(failure.fieldErrors ?? {}),
    });
  };

  const changeSections = (sections: SectionRecord[], isStructural: boolean): void => {
    setDraft({ ...draft, sections });
    if (isStructural) setErrors(withoutSectionErrors(errors)); // their indexes no longer match
  };

  const onKeyDown = useEffectEvent((event: KeyboardEvent): void => {
    if (!(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== "s") return;
    event.preventDefault();
    save();
  });

  useEffect(() => {
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    if (!isDirty && !uploads.isBusy) return;
    const warn = (event: BeforeUnloadEvent): void => {
      event.preventDefault();
      event.returnValue = true; // older browsers ask only when this is set
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [isDirty, uploads.isBusy]);

  const errorAt = (path: string): string | undefined => projectFieldMessage(t, s, errors[path]);
  const title = draft.title[lang] || draft.title.en || draft.title.tr || saved.record.title[lang];
  const industry = options.industries.find((option) => option.id === draft.industry)?.label[lang];
  const description = [draft.company, industry, `/work/${draft.slug}`].filter(Boolean).join(" · ");
  const previewUrl = `${siteUrl.replace(/\/+$/, "")}/${PREVIEW_LOCALE}/work/${saved.record.slug}`;
  const layout = typeof draft.layout === "string" ? draft.layout : undefined;

  return (
    <>
      <PageHeader
        icon={faFolderOpen}
        title={title}
        description={description}
        actions={
          <>
            {saved.record.status === "published" ? (
              <ButtonLink href={previewUrl} external externalNote={t.chrome.opensInNewTab}>
                {t.actions.preview}
              </ButtonLink>
            ) : null}
            <SaveShortcutTooltip label={t.shortcuts.save}>
              <Button variant="primary" icon={faFloppyDisk} loading={pending} disabled={!isDirty} aria-keyshortcuts="Meta+S Control+S" onClick={save}>
                {t.actions.save}
              </Button>
            </SaveShortcutTooltip>
          </>
        }
      />
      <PageBody className="flex flex-col gap-4">
        <EditorStatusBar
          projectTitle={title}
          tabLabel={s.editor.tabs[tab]}
          status={saved.record.status}
          isDirty={isDirty}
          lastSaved={fill(s.editor.lastSaved, { date: formatRelative(saved.updatedAt, lang, new Date(now)) })}
        />
        <Tabs
          idBase={TABS_ID}
          label={s.editor.tabsLabel}
          value={tab}
          onChange={(next) => (next === tab ? undefined : uploads.ask(() => changeTab(next)))}
          tabs={EDITOR_TABS.map((entry) => ({ id: entry, label: s.editor.tabs[entry], count: entry === "case" ? draft.sections.length : undefined }))}
        />
        <TabPanel idBase={TABS_ID} id="general" active={tab === "general"} className="pt-2">
          <div className="flex flex-col gap-6">
            <GeneralTab record={draft} onChange={setDraft} errorAt={errorAt} industries={options.industries} />
            {/* Outside the draft: the password has its own buttons and applies at once, whatever "Kaydet" does. */}
            <PasswordCard projectId={id} projectTitle={title} lock={lock} limits={options.password} />
          </div>
        </TabPanel>
        <TabPanel idBase={TABS_ID} id="case" active={tab === "case"} className="pt-2">
          <ProjectSlugContext value={saved.record.slug}>
            <CaseTab
              sections={draft.sections}
              layout={layout}
              selectedIndex={Math.min(sectionIndex, Math.max(0, draft.sections.length - 1))}
              options={options}
              media={media}
              errorAt={errorAt}
              onSelect={setSectionIndex}
              onChange={changeSections}
              overview={overviewDraft(draft)}
              onOverviewChange={(overview) => setDraft(setOverview(draft, overview))}
            />
          </ProjectSlugContext>
        </TabPanel>
        <TabPanel idBase={TABS_ID} id="cover" active={tab === "cover"} className="pt-2">
          <CoverTab
            cover={draft.cover}
            title={draft.title}
            media={media}
            onChange={(cover) => setDraft({ ...draft, cover })}
            heroArt={draft.heroArt}
            onHeroArtChange={(heroArt) => setDraft(setField(draft, "heroArt", heroArt))}
            layout={layout}
            theme={draft.theme}
            onThemeChange={(theme) => setDraft({ ...draft, theme })}
          />
        </TabPanel>
        <TabPanel idBase={TABS_ID} id="seo" active={tab === "seo"} className="pt-2">
          <SeoTab record={draft} limits={options.limits} siteUrl={siteUrl} siteName={siteName} errorAt={errorAt} onChange={setDraft} />
        </TabPanel>
      </PageBody>
      <LeaveGuard isDirty={isDirty} isUploading={uploads.isBusy} />
    </>
  );
}
