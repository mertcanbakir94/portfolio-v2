"use client";

import { useState } from "react";
import { faImage as faPhoto } from "@fortawesome/free-regular-svg-icons";
import { faBriefcase, faCircleCheck, faFolderOpen, faGear, faImage, faLayerGroup, faRocket } from "@fortawesome/free-solid-svg-icons";
import { publishAction } from "@/app/panel/(app)/actions";
import { Button } from "@/components/panel/ui/button";
import { Icon, type IconDefinition } from "@/components/panel/ui/icon";
import { Dialog } from "@/components/panel/ui/overlay";
import { useRunAction, useToast } from "@/components/panel/ui/toast";
import { formatDateTime, formatRelative } from "@/lib/cms/format";
import { fill } from "@/lib/cms/i18n";
import { PUBLISH } from "@/lib/cms/i18n/publish";
import { OVERVIEW } from "@/lib/cms/i18n/screens";
import type { ActivityRecord } from "@/lib/cms/schema";
import type { PublishState } from "@/lib/cms/services/publish";
import { usePanel } from "./panel-context";

export const AREA_ICONS: Record<ActivityRecord["area"], IconDefinition> = {
  project: faFolderOpen,
  home: faLayerGroup,
  role: faBriefcase,
  photo: faPhoto,
  media: faImage,
  settings: faGear,
  release: faRocket,
};

/** "CareGarden · güncellendi": one line of the change log. */
export function useActivityText(): (entry: ActivityRecord) => string {
  const { lang } = usePanel();
  const r = OVERVIEW[lang].recent;
  return (entry) => {
    if (entry.area !== "release") return fill(r.entry, { subject: entry.subject, action: r.actions[entry.action] });
    // A publish with nothing waiting still refreshes the release; "0 changes published" reads like an error.
    return entry.subject === "0" ? r.releaseEmpty : fill(r.release, { count: entry.subject });
  };
}

/** Publishes every saved change at once; the page data (and the sidebar card) refresh after it. */
export function usePublish(): { pending: boolean; publish: (onDone?: () => void) => void } {
  const { lang } = usePanel();
  const { pending, run } = useRunAction();
  const { toast } = useToast();
  const publish = (onDone?: () => void): void =>
    run(publishAction, {
      success: false,
      onSuccess: (data) => {
        toast({ tone: "success", message: fill(PUBLISH[lang].published, { count: data.changeCount }) });
        onDone?.();
      },
    });
  return { pending, publish };
}

export interface PendingDialogProps {
  open: boolean;
  onClose: () => void;
  state: PublishState;
}

/** What publishing will put on the site, with the button that does it. */
export function PendingDialog({ open, onClose, state }: PendingDialogProps) {
  const { t, lang } = usePanel();
  const w = PUBLISH[lang];
  const { pending, publish } = usePublish();
  const activityText = useActivityText();
  const hidden = state.pendingChanges - state.pending.length;

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={w.dialogTitle}
      description={w.dialogText}
      closeLabel={t.actions.close}
      footer={
        <>
          <Button onClick={onClose}>{w.cancel}</Button>
          <Button variant="primary" icon={faRocket} loading={pending} disabled={state.pendingChanges === 0} onClick={() => publish(onClose)}>
            {fill(w.publishCount, { count: state.pendingChanges })}
          </Button>
        </>
      }
    >
      <ul className="flex flex-col">
        {state.pending.map((entry, index) => (
          <li key={`${entry.at}-${index}`} className="flex items-center gap-3 border-b border-stroke-soft-200 py-2.5 last:border-b-0">
            <span className="grid size-8 shrink-0 place-items-center rounded-full bg-bg-weak-50 text-icon-sub-600">
              <Icon icon={AREA_ICONS[entry.area]} size={16} />
            </span>
            <p className="min-w-0 flex-1 truncate text-paragraph-sm text-text-strong-950">{activityText(entry)}</p>
            <time dateTime={entry.at} className="shrink-0 text-paragraph-xs text-text-sub-600">
              {formatRelative(entry.at, lang, new Date())}
            </time>
          </li>
        ))}
      </ul>
      {hidden > 0 ? <p className="pt-2 text-paragraph-xs text-text-sub-600">{fill(w.more, { count: hidden })}</p> : null}
    </Dialog>
  );
}

/** The sidebar card on every page: whether saved changes wait to go live, and the button that publishes them. */
export function PublishCard({ state }: { state: PublishState }) {
  const { lang } = usePanel();
  const w = PUBLISH[lang];
  const { pending, publish } = usePublish();
  const [isOpen, setIsOpen] = useState(false);

  if (state.pendingChanges === 0) {
    return (
      <section aria-label={w.upToDate} className="flex items-center gap-3 rounded-12 border border-stroke-soft-200 bg-bg-weak-50 p-3">
        <span className="grid size-8 shrink-0 place-items-center rounded-full bg-success-lighter text-success-base" aria-hidden>
          <Icon icon={faCircleCheck} size={16} />
        </span>
        <div className="min-w-0">
          <p className="text-label-sm text-text-strong-950">{w.upToDate}</p>
          <p className="truncate text-paragraph-xs text-text-sub-600">
            {state.lastPublishedAt ? fill(w.upToDateText, { date: formatDateTime(state.lastPublishedAt, lang) }) : w.neverPublished}
          </p>
        </div>
      </section>
    );
  }

  const title = fill(w.pendingTitle, { count: state.pendingChanges });
  return (
    <section aria-label={title} className="flex flex-col gap-3 rounded-12 border border-warning-light bg-warning-lighter p-3">
      <div className="min-w-0">
        <p className="text-label-sm text-text-strong-950">{title}</p>
        <p className="text-paragraph-xs text-text-sub-600">{w.pendingText}</p>
      </div>
      <div className="flex items-center gap-2">
        <Button variant="primary" size="sm" icon={faRocket} loading={pending} onClick={() => publish()} className="flex-1">
          {w.publish}
        </Button>
        <Button size="sm" variant="ghost" onClick={() => setIsOpen(true)}>
          {w.seeChanges}
        </Button>
      </div>
      <PendingDialog open={isOpen} onClose={() => setIsOpen(false)} state={state} />
    </section>
  );
}
