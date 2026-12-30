"use client";

import { useId, type ReactNode } from "react";
import { faChevronDown, faChevronUp } from "@fortawesome/free-solid-svg-icons";
import { usePanel } from "@/components/panel/shell/panel-context";
import { cx } from "@/components/panel/ui/cx";
import { Badge, LocaleBadges } from "@/components/panel/ui/display";
import { Icon } from "@/components/panel/ui/icon";
import { localeCompleteness } from "@/components/panel/ui/localized";
import { EXPERIENCE } from "@/lib/cms/i18n/experience";
import type { RoleRecord } from "@/lib/cms/schema";
import { rolePeriod, roleTitle } from "./role-model";

export interface RoleCardProps {
  /** DOM id of the card (see roleCardId). */
  id: string;
  /** The stored role, shown in the header; null for a role that is being added. */
  stored: RoleRecord | null;
  isOpen: boolean;
  /** The card holds edits that are not saved. */
  isDirty: boolean;
  onToggle: () => void;
  /** Drag handle from the sortable list. */
  handle?: ReactNode;
  /** The "…" menu. */
  menu?: ReactNode;
  /** The form; rendered only while the card is open. */
  children: ReactNode;
}

/**
 * One role: a header row (title, "Company · start – end", language badges, menu) that opens the form.
 * The title is the accordion button; its hit area covers the row up to the drag handle.
 */
export function RoleCard({ id, stored, isOpen, isDirty, onToggle, handle, menu, children }: RoleCardProps) {
  const { t, lang } = usePanel();
  const s = EXPERIENCE[lang];
  const buttonId = useId();
  const panelId = useId();
  const title = stored ? roleTitle(stored, lang, s.untitled) : s.newRole;
  const details = stored ? [stored.company, rolePeriod(stored, lang, s)].filter(Boolean).join(" · ") : s.newRoleNote;

  return (
    <article id={id} className={cx("scroll-mt-[var(--panel-sticky-top)] rounded-16 border bg-bg-white-0 shadow-regular-xs transition-ui", isOpen ? "border-stroke-strong-950" : "border-stroke-soft-200")}>
      <div className="flex items-center gap-2 p-4">
        {handle}
        <div className="relative flex min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-2">
          <div className="min-w-0 flex-1 sm:basis-48">
            <h2 className="text-label-md text-text-strong-950">
              <button id={buttonId} type="button" aria-expanded={isOpen} aria-controls={panelId} onClick={onToggle} className="max-w-full rounded-4 text-left after:absolute after:inset-0">
                {title}
              </button>
            </h2>
            <p className="text-paragraph-sm text-text-sub-600 sm:truncate">{details}</p>
          </div>
          {/* on phones the badges take a row of their own, so the menu and the arrow stay beside the title */}
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2 max-sm:order-last max-sm:basis-full">
            {isDirty ? (
              <Badge tone="warning" dot>
                {s.unsaved}
              </Badge>
            ) : null}
            {stored ? <LocaleBadges complete={localeCompleteness([stored.title, stored.summary])} labels={{ complete: t.status.complete, missing: t.status.missing }} /> : null}
          </div>
          {menu}
          <Icon icon={isOpen ? faChevronUp : faChevronDown} className="text-icon-sub-600" />
        </div>
      </div>
      <div id={panelId} role="region" aria-labelledby={buttonId} hidden={!isOpen} className="border-t border-stroke-soft-200 p-4 sm:p-5">
        {isOpen ? children : null}
      </div>
    </article>
  );
}
