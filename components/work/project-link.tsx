"use client";

import type { MouseEvent, PointerEvent, ReactNode } from "react";
import type { Locale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dictionary";
import { workHref } from "@/lib/site";
import { findBySlug } from "@/lib/work-types";
import { useSiteContent } from "@/components/providers/site-content";
import { useProjectSheet } from "@/components/work/project-sheet";
import { useWorkAccess } from "@/components/work/work-access";

interface ProjectLinkProps {
  slug: string;
  locale: Locale;
  className?: string;
  children: ReactNode;
  onPointerEnter?: (event: PointerEvent<HTMLAnchorElement>) => void;
  onPointerLeave?: () => void;
}

/**
 * Real link to the case-study page; a plain click opens the sheet in place.
 * For a locked project the click asks for the password first, and the link says so to a screen reader.
 */
export function ProjectLink({ slug, locale, className, children, onPointerEnter, onPointerLeave }: ProjectLinkProps) {
  const { open } = useProjectSheet();
  const { cards } = useSiteContent();
  const access = useWorkAccess();
  const card = findBySlug(cards, slug);
  const isLocked = card ? access.isLocked(card) : false;

  const onClick = (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return; // new tab etc.
    e.preventDefault();
    open(slug, e.currentTarget);
  };

  return (
    // href is the indexable case-study page (crawlers, new tabs); a plain click opens the sheet in place.
    <a
      href={workHref(locale, slug)}
      onClick={onClick}
      aria-haspopup="dialog"
      data-locked={isLocked ? "" : undefined}
      className={className}
      onPointerEnter={onPointerEnter}
      onPointerLeave={onPointerLeave}
    >
      {children}
      {isLocked && <span className="sr-only"> {getDict(locale).lock.cardHint}</span>}
    </a>
  );
}
