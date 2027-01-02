"use client";

import { OpticalText } from "@/components/ui/optical-text";
import { useCallback, useEffect, useMemo, useState } from "react";
import { loadCaseStudyAction } from "@/app/[locale]/work/actions";
import type { Locale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dictionary";
import type { ProjectCard } from "@/lib/site-content/types";
import { INDUSTRY_LABEL, type Project } from "@/lib/work-types";

/* The sheet does not ship with the case studies: it asks the server for one when it opens.
   A locked case study only comes back for a visitor who unlocked it. */

export interface LoadedCaseStudy {
  project: Project;
}

export type CaseStudyState = { status: "loading" } | ({ status: "ok" } & LoadedCaseStudy) | { status: "notFound" } | { status: "error" };

/** Case studies already fetched in this visit, by slug: reopening one, or stepping back to it, is instant. */
export interface CaseStudyCache {
  entries: Readonly<Record<string, LoadedCaseStudy>>;
  store: (slug: string, loaded: LoadedCaseStudy) => void;
}

export function useCaseStudyCache(): CaseStudyCache {
  const [entries, setEntries] = useState<Record<string, LoadedCaseStudy>>({});
  const store = useCallback((slug: string, loaded: LoadedCaseStudy) => setEntries((current) => ({ ...current, [slug]: loaded })), []);
  return useMemo(() => ({ entries, store }), [entries, store]);
}

interface Failure {
  slug: string;
  status: "notFound" | "error";
}

interface CaseStudyHandle {
  state: CaseStudyState;
  retry: () => void;
}

/**
 * The case study for `slug`: from the cache, or fetched now. `onLocked` is called when the
 * server refuses it (the page thought it was open: the password changed or the unlock expired).
 */
export function useCaseStudy(slug: string, cache: CaseStudyCache, onLocked: (slug: string) => void): CaseStudyHandle {
  const [failure, setFailure] = useState<Failure | null>(null);
  const [attempt, setAttempt] = useState(0);
  const { entries, store } = cache;
  const cached = Object.hasOwn(entries, slug) ? entries[slug] : undefined;
  const isCached = cached !== undefined;

  useEffect(() => {
    if (isCached) return;
    let isCancelled = false;
    loadCaseStudyAction(slug)
      .then((result) => {
        if (isCancelled) return;
        if (result.status === "ok") store(slug, { project: result.project });
        else if (result.status === "locked") onLocked(slug);
        else setFailure({ slug, status: "notFound" });
      })
      .catch(() => {
        // the request did not get through; the sheet says so and offers to try again
        if (!isCancelled) setFailure({ slug, status: "error" });
      });
    return () => {
      isCancelled = true;
    };
  }, [slug, isCached, attempt, store, onLocked]);

  const retry = useCallback(() => {
    setFailure(null);
    setAttempt((count) => count + 1);
  }, []);

  if (cached) return { state: { status: "ok", ...cached }, retry };
  if (failure?.slug === slug) return { state: { status: failure.status }, retry };
  return { state: { status: "loading" }, retry };
}

interface PendingProps {
  card: ProjectCard;
  locale: Locale;
  status: "loading" | "notFound" | "error";
  onRetry: () => void;
  onClose: () => void;
}

const NOTICE_BUTTON = "inline-flex min-h-11 items-center justify-center rounded-full px-5 py-3 text-sm font-medium tracking-tight transition-transform duration-300 active:scale-[0.97]";

/**
 * What the sheet shows before a case study has arrived: the heading from the project card,
 * then quiet placeholder blocks while it loads, or a sentence saying why it could not be shown.
 */
export function CaseStudyPending({ card, locale, status, onRetry, onClose }: PendingProps) {
  const dict = getDict(locale);
  const t = dict.sheet;
  const isLoading = status === "loading";

  return (
    <article aria-busy={isLoading} className="mx-auto max-w-[1240px] pb-[var(--frame)]">
      <header className="frame pb-10 pt-8 sm:pt-12">
        <p className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-fog-ink">
          <span className="rounded-full bg-solid px-3 py-1 font-medium text-on-solid">{INDUSTRY_LABEL[card.industry][locale]}</span>
          <span>{dict.cs.caseStudy}</span>
          <span>{card.platforms[locale].join(" · ")}</span>
        </p>
        <h2 id="sheet-title" className="display mt-5 text-[clamp(2.5rem,8vw,6.5rem)] font-semibold">
          <OpticalText text={card.title[locale]} />
        </h2>
        <p className="mt-5 max-w-2xl text-sublead">{card.summary[locale]}</p>
      </header>

      {isLoading ? (
        <div className="frame">
          <p role="status" className="flex items-center gap-2.5 text-sm text-fog-ink">
            <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-accent motion-safe:animate-pulse" />
            {t.loading}
          </p>
          <div aria-hidden className="mt-5 grid gap-[var(--gutter)] motion-safe:animate-pulse">
            <div className="aspect-[4/3] w-full rounded-[22px] bg-paper-2 md:aspect-[16/7]" />
            <div className="grid gap-[var(--gutter)] md:grid-cols-3">
              <div className="h-32 rounded-[20px] bg-surface" />
              <div className="h-32 rounded-[20px] bg-surface max-md:hidden" />
              <div className="h-32 rounded-[20px] bg-surface max-md:hidden" />
            </div>
          </div>
        </div>
      ) : (
        <div className="frame">
          <div role="alert" className="max-w-xl rounded-[20px] bg-surface p-5 sm:p-6">
            <p className="text-[1.0625rem] font-semibold leading-snug">{status === "error" ? t.loadFailed : t.notFound}</p>
            <div className="mt-5 flex flex-wrap gap-2">
              {status === "error" && (
                <button type="button" onClick={onRetry} className={`${NOTICE_BUTTON} bg-solid text-on-solid hover:bg-solid-hover`}>
                  {t.retry}
                </button>
              )}
              <button type="button" onClick={onClose} className={`${NOTICE_BUTTON} ring-1 ring-inset ring-fg/35 hover:ring-fg`}>
                {t.close}
              </button>
            </div>
          </div>
        </div>
      )}
    </article>
  );
}
