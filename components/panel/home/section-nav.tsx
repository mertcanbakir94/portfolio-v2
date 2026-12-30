"use client";

import { useId, type ReactNode } from "react";
import { faAlignLeft, faBriefcase, faCamera, faCircleExclamation, faEnvelope, faFolderOpen, faGraduationCap, faHeading, faSliders, faWandMagicSparkles } from "@fortawesome/free-solid-svg-icons";
import { PanelLink, usePanel } from "@/components/panel/shell/panel-context";
import { cx } from "@/components/panel/ui/cx";
import { Icon, type IconDefinition } from "@/components/panel/ui/icon";
import { SortableItem, SortableList } from "@/components/panel/ui/sortable";
import type { HomeSection } from "@/lib/cms/home-config";
import { fill } from "@/lib/cms/i18n";
import type { HomeStrings } from "@/lib/cms/i18n/home";
import type { HomeSectionId } from "@/lib/cms/schema";
import { homeOrder, type MovableSectionId } from "@/lib/home-order";

export const SECTION_ICONS: Record<HomeSectionId, IconDefinition> = {
  hero: faHeading,
  work: faFolderOpen,
  approach: faWandMagicSparkles,
  experience: faBriefcase,
  roots: faGraduationCap,
  caps: faSliders,
  photos: faCamera,
  contact: faEnvelope,
  footer: faAlignLeft,
};

export interface SectionNavProps {
  sections: readonly HomeSection[];
  /** The sections that can be moved, top to bottom as on the site. */
  order: readonly MovableSectionId[];
  active: HomeSectionId;
  /** Sections with a field error after a failed save. */
  invalid: ReadonlySet<HomeSectionId>;
  strings: HomeStrings["sections"];
  onReorder: (order: MovableSectionId[]) => void;
}

const ROW = "flex h-9 min-w-0 items-center rounded-8 pr-1 text-label-sm transition-colors duration-200";

function rowClass(isActive: boolean): string {
  return cx(ROW, isActive ? "bg-bg-weak-50 text-text-strong-950" : "bg-bg-white-0 text-text-sub-600 hover:bg-bg-weak-50 hover:text-text-strong-950");
}

/**
 * "BÖLÜMLER": the sections of the home page, in the order the site shows them. Each is a link (?section=…),
 * so the open one survives a reload. Those between the hero and the footer are moved by their handle.
 */
export function SectionNav({ sections, order, active, invalid, strings, onReorder }: SectionNavProps) {
  const { lang } = usePanel();
  const headingId = useId();
  const labelOf = (id: HomeSectionId): string => sections.find((section) => section.id === id)?.label[lang] ?? id;

  const link = (id: HomeSectionId): ReactNode => (
    <PanelLink href={`/home?section=${id}`} scroll={false} aria-current={id === active ? "page" : undefined} className="flex h-full min-w-0 flex-1 items-center gap-2 rounded-8 pl-2">
      <Icon icon={SECTION_ICONS[id]} className={id === active ? "text-primary-base" : "text-icon-sub-600"} />
      <span className="min-w-0 flex-1 truncate">{labelOf(id)}</span>
      {invalid.has(id) ? <Icon icon={faCircleExclamation} size={16} className="text-error-base" title={strings.hasErrors} /> : null}
    </PanelLink>
  );

  return (
    <nav aria-labelledby={headingId} className="min-w-0 xl:sticky xl:top-[var(--panel-sticky-top)] xl:self-start">
      <h2 id={headingId} className="px-2 pt-2 pb-3 text-subheading-xs text-text-soft-400 uppercase">
        {strings.heading}
      </h2>
      <SortableList ids={[...order]} onReorder={(ids) => onReorder(homeOrder(ids))} layout="grid">
        <ul className="grid grid-cols-2 gap-1 sm:grid-cols-3 xl:grid-cols-1">
          <li className={rowClass(active === "hero")}>{link("hero")}</li>
          {order.map((id) => (
            <SortableItem key={id} id={id} as="li" handleLabel={fill(strings.drag, { name: labelOf(id) })} className={rowClass(id === active)}>
              {(handle) => (
                <>
                  {link(id)}
                  {handle}
                </>
              )}
            </SortableItem>
          ))}
          <li className={rowClass(active === "footer")}>{link("footer")}</li>
        </ul>
      </SortableList>
      <p className="px-2 pt-3 text-paragraph-xs text-text-sub-600">{strings.orderHint}</p>
    </nav>
  );
}
