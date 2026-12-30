"use client";

import { useEffect, useState, type FormEvent } from "react";
import { faFloppyDisk, faGear } from "@fortawesome/free-solid-svg-icons";
import { saveSettingsAction } from "@/app/panel/(app)/settings/actions";
import { PageBody, PageHeader } from "@/components/panel/shell/page-header";
import { usePanel } from "@/components/panel/shell/panel-context";
import { Button, ButtonLink } from "@/components/panel/ui/button";
import { Badge, TabPanel, Tabs } from "@/components/panel/ui/display";
import { useRunAction } from "@/components/panel/ui/toast";
import { SETTINGS } from "@/lib/cms/i18n/settings";
import type { SettingsRecord } from "@/lib/cms/schema";
import { SETTINGS_TABS, errorCount, firstErrorTab, tabQuery, withoutErrors, type FieldErrors, type SettingsTab } from "./model";
import { SeoTab, type SeoLimits } from "./seo-tab";
import { GeneralTab, LanguagesTab, SocialTab } from "./settings-tabs";
import { SaveShortcutTooltip } from "@/components/panel/ui/tooltip";

const FORM_ID = "settings-form";
const TABS_ID = "settings";

export interface SettingsViewProps {
  settings: SettingsRecord;
  /** The stored version of `settings`, sent back on save so settings changed elsewhere are not overwritten. */
  updatedAt: string;
  /** The tab named in the URL (?tab=seo). */
  initialTab: SettingsTab;
  limits: SeoLimits;
}

function isSame(a: SettingsRecord, b: SettingsRecord): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

/** Warn before the tab is closed or reloaded while there are unsaved changes. */
function useLeaveWarning(active: boolean): void {
  useEffect(() => {
    if (!active) return;
    const warn = (event: BeforeUnloadEvent): void => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [active]);
}

export function SettingsView({ settings, updatedAt, initialTab, limits }: SettingsViewProps) {
  const { t, lang } = usePanel();
  const s = SETTINGS[lang];
  const { pending, run } = useRunAction();
  const [saved, setSaved] = useState(settings);
  const [version, setVersion] = useState(updatedAt);
  const [draft, setDraft] = useState(settings);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [tab, setTab] = useState(initialTab);
  const isDirty = !isSame(draft, saved);
  useLeaveWarning(isDirty);

  const openTab = (next: SettingsTab): void => {
    setTab(next);
    window.history.replaceState(null, "", `${window.location.pathname}${tabQuery(next)}`);
  };

  const change = (patch: Partial<SettingsRecord>): void => {
    setDraft((current) => ({ ...current, ...patch }));
    setErrors((current) => withoutErrors(current, Object.keys(patch)));
  };

  const save = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    if (!isDirty || pending) return;
    run(() => saveSettingsAction(draft, version), {
      success: s.saved,
      onSuccess: ({ record, updatedAt: stored }) => {
        setSaved(record);
        setVersion(stored);
        setDraft(record);
        setErrors({});
      },
      onFailure: (failure) => {
        const fieldErrors = failure.fieldErrors ?? {};
        setErrors(fieldErrors);
        const errorTab = firstErrorTab(fieldErrors);
        if (errorTab) openTab(errorTab);
      },
    });
  };

  const tabProps = { draft, errors, onChange: change };

  return (
    <>
      <PageHeader
        icon={faGear}
        title={s.title}
        description={s.description}
        actions={
          <>
            {/* no box of its own, so an empty one leaves no gap */}
            <span role="status" className="contents">
              {isDirty ? (
                <Badge tone="primary" dot>
                  {t.status.unsaved}
                </Badge>
              ) : null}
            </span>
            <ButtonLink href={saved.url} external externalNote={t.chrome.opensInNewTab}>
              {t.actions.viewOnSite}
            </ButtonLink>
            <SaveShortcutTooltip label={t.shortcuts.save}>
              <Button type="submit" form={FORM_ID} variant="primary" icon={faFloppyDisk} loading={pending} disabled={!isDirty} aria-keyshortcuts="Meta+S Control+S">
                {t.actions.save}
              </Button>
            </SaveShortcutTooltip>
          </>
        }
      />
      <PageBody>
        <Tabs
          label={s.tabsLabel}
          idBase={TABS_ID}
          value={tab}
          onChange={openTab}
          tabs={SETTINGS_TABS.map((id) => ({ id, label: s.tabs[id], count: errorCount(errors, id) || undefined }))}
        />
        <form id={FORM_ID} noValidate onSubmit={save} data-save-shortcut>
          <TabPanel idBase={TABS_ID} id="general" active={tab === "general"}>
            <GeneralTab {...tabProps} />
          </TabPanel>
          <TabPanel idBase={TABS_ID} id="seo" active={tab === "seo"}>
            <SeoTab {...tabProps} limits={limits} />
          </TabPanel>
          <TabPanel idBase={TABS_ID} id="social" active={tab === "social"}>
            <SocialTab {...tabProps} onOpenTab={openTab} />
          </TabPanel>
          <TabPanel idBase={TABS_ID} id="languages" active={tab === "languages"}>
            <LanguagesTab {...tabProps} />
          </TabPanel>
        </form>
      </PageBody>
    </>
  );
}
