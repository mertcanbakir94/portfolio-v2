"use client";

import { createContext, Suspense, useCallback, useContext, useEffect, useMemo, useRef, useState, type MutableRefObject, type ReactNode } from "react";
import { useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { useReducedMotion } from "@/lib/use-reduced-motion";
import { AT_REST, EASE, shiftY } from "@/lib/motion";
import { findBySlug, neighbourOf, positionOf, siblingOf } from "@/lib/work-types";
import type { Locale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dictionary";
import { SCROLL_LOCK_ALLOW_ATTR } from "@/lib/scroll-lock";
import type { ProjectCard } from "@/lib/site-content/types";
import { useSiteContent } from "@/components/providers/site-content";
import { CaseStudy } from "@/components/case-study/case-study";
import { CaseStudyScrollProvider } from "@/components/case-study/chapter-nav";
import { CaseStudyPending, useCaseStudy, useCaseStudyCache, type CaseStudyCache } from "@/components/work/case-study-loader";
import { SheetBar } from "@/components/work/sheet-bar";
import { EDGE_SHOW_AFTER_PX, ScrollEdge, holdPageScroll, useSheetLenis } from "@/components/work/sheet-scroll";
import { UnlockDialog } from "@/components/work/unlock-dialog";
import { WorkAccessProvider, useWorkAccess } from "@/components/work/work-access";

/** The URL parameter that holds the open project. */
export const PROJECT_PARAM = "project";
const SHEET_SPRING = {
  type: "spring" as const,
  stiffness: 320,
  damping: 34,
  mass: 0.8,
};
const FOCUS_RESTORE_MS = 80;
/** The case study's chapter bar sticks just under the sheet's floating bar (--sheet-bar is 60px). */
const SHEET_STICK_TOP_PX = 68;
/** The loading placeholder leaves quickly, so a case study that has arrived is not kept waiting behind it. */
const PENDING_EXIT_S = 0.16;

interface SheetApi {
  /** Open a project's case study. A locked one asks for its password first. */
  open: (slug: string, origin?: HTMLElement | null) => void;
}

const SheetContext = createContext<SheetApi | null>(null);

export function useProjectSheet(): SheetApi {
  const ctx = useContext(SheetContext);
  if (!ctx) throw new Error("useProjectSheet must be used inside <ProjectSheetProvider>");
  return ctx;
}

function focusedElement(): HTMLElement | null {
  return document.activeElement instanceof HTMLElement ? document.activeElement : null;
}

/**
 * Owns the case-study bottom sheet and the unlock dialog of locked projects.
 * State lives in the URL (?project=slug) so it is shareable and Back closes it.
 * The sheet gets project cards only; a case study is fetched when it opens (case-study-loader.tsx).
 */
export function ProjectSheetProvider({ locale, children }: { locale: Locale; children: ReactNode }) {
  return (
    <WorkAccessProvider>
      <SheetController locale={locale}>{children}</SheetController>
    </WorkAccessProvider>
  );
}

/** A locked project someone asked to open: the dialog is up until it is unlocked or dismissed. */
interface UnlockRequest {
  slug: string;
  /** what gets the focus back when the dialog closes */
  origin: HTMLElement | null;
}

function SheetController({ locale, children }: { locale: Locale; children: ReactNode }) {
  const { cards } = useSiteContent();
  const access = useWorkAccess();
  const cache = useCaseStudyCache();
  const pushedRef = useRef(false);
  const originRef = useRef<HTMLElement | null>(null);
  const [request, setRequest] = useState<UnlockRequest | null>(null);

  /** Put the project in the URL; the sheet follows it. A first project adds a history entry, a switch replaces it. */
  const show = useCallback((slug: string) => {
    const url = new URL(window.location.href);
    const isOpen = url.searchParams.has(PROJECT_PARAM);
    url.searchParams.set(PROJECT_PARAM, slug);
    url.hash = "";
    if (isOpen) {
      window.history.replaceState(null, "", url);
      return;
    }
    window.history.pushState(null, "", url);
    pushedRef.current = true;
  }, []);

  const close = useCallback(() => {
    if (pushedRef.current) {
      pushedRef.current = false;
      window.history.back();
      return;
    }
    const url = new URL(window.location.href);
    url.searchParams.delete(PROJECT_PARAM);
    window.history.replaceState(null, "", url);
  }, []);

  /** Show a project, or ask for its password first when it is locked for this visitor. */
  const ask = useCallback(
    (slug: string, origin: HTMLElement | null, isSwitch: boolean) => {
      const card = findBySlug(cards, slug);
      if (card && access.isLocked(card)) {
        setRequest({ slug, origin });
        return;
      }
      if (!isSwitch) originRef.current = origin; // the card that gets the focus back when the sheet closes
      show(slug);
    },
    [cards, access, show],
  );

  const open = useCallback((slug: string, origin?: HTMLElement | null) => ask(slug, origin ?? focusedElement(), false), [ask]);
  /** Inside the sheet: previous / next and the cards at the end of a case study. */
  const navigate = useCallback((slug: string) => ask(slug, focusedElement(), true), [ask]);

  /** A locked project reached without a click (a shared link, or the server refusing it): close the sheet, ask for the password. */
  const askFromSheet = useCallback(
    (slug: string) => {
      close();
      setRequest({ slug, origin: null });
    },
    [close],
  );

  const dismiss = useCallback(() => setRequest(null), []);

  const { markUnlocked, markLocked } = access;
  const onUnlocked = useCallback(() => {
    if (!request) return;
    markUnlocked(request.slug);
    const isSheetOpen = new URL(window.location.href).searchParams.has(PROJECT_PARAM);
    if (!isSheetOpen) originRef.current = request.origin;
    setRequest(null);
    show(request.slug);
  }, [request, markUnlocked, show]);

  const api = useMemo<SheetApi>(() => ({ open }), [open]);
  const requested = request ? findBySlug(cards, request.slug) : undefined;

  return (
    <SheetContext.Provider value={api}>
      {children}
      <Suspense fallback={null}>
        <SheetHost locale={locale} cache={cache} originRef={originRef} onClose={close} onNavigate={navigate} onNeedsUnlock={askFromSheet} onRefused={markLocked} />
      </Suspense>
      {request && requested && (
        <UnlockDialog key={request.slug} card={requested} locale={locale} returnFocusTo={request.origin} onClose={dismiss} onUnlocked={onUnlocked} />
      )}
    </SheetContext.Provider>
  );
}

interface SheetHostProps {
  locale: Locale;
  cache: CaseStudyCache;
  originRef: MutableRefObject<HTMLElement | null>;
  onClose: () => void;
  onNavigate: (slug: string) => void;
  /** the project in the URL is locked for this visitor */
  onNeedsUnlock: (slug: string) => void;
  /** the server refused a case study the page thought was open */
  onRefused: (slug: string) => void;
}

function SheetHost({ locale, cache, originRef, onClose, onNavigate, onNeedsUnlock, onRefused }: SheetHostProps) {
  const params = useSearchParams();
  const { cards } = useSiteContent();
  const access = useWorkAccess();
  const card = findBySlug(cards, params.get(PROJECT_PARAM));
  const isLocked = card ? access.isLocked(card) : false;
  // Until the server has said what this visitor unlocked, a locked project in the URL waits: neither sheet nor dialog.
  const lockedSlug = card && isLocked && access.isKnown ? card.slug : null;
  const shown = card && !isLocked ? card : undefined;

  useEffect(() => {
    if (lockedSlug) onNeedsUnlock(lockedSlug);
  }, [lockedSlug, onNeedsUnlock]);

  // Return focus to the card that opened the sheet.
  const isOpen = shown !== undefined;
  const wasOpen = useRef(false);
  useEffect(() => {
    if (isOpen) {
      wasOpen.current = true;
    } else if (wasOpen.current) {
      wasOpen.current = false;
      const origin = originRef.current;
      // wait for the URL/back navigation to settle before moving focus
      window.setTimeout(() => origin?.isConnected && origin.focus({ preventScroll: true }), FOCUS_RESTORE_MS);
    }
  }, [isOpen, originRef]);

  return (
    <AnimatePresence>
      {shown && <Sheet key="sheet" card={shown} cards={cards} locale={locale} cache={cache} onClose={onClose} onNavigate={onNavigate} onRefused={onRefused} />}
    </AnimatePresence>
  );
}

interface SheetProps {
  card: ProjectCard;
  cards: ProjectCard[];
  locale: Locale;
  cache: CaseStudyCache;
  onClose: () => void;
  onNavigate: (slug: string) => void;
  onRefused: (slug: string) => void;
}

function Sheet({ card, cards, locale, cache, onClose, onNavigate, onRefused }: SheetProps) {
  const t = getDict(locale).sheet;
  const { site } = useSiteContent();
  const access = useWorkAccess();
  const rm = useReducedMotion();
  const panelRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const prev = siblingOf(cards, card.slug, -1);
  const next = siblingOf(cards, card.slug, 1);
  // the cards that close the case study stop at either end of the list, unlike the bar above
  const before = neighbourOf(cards, card.slug, -1);
  const after = neighbourOf(cards, card.slug, 1);
  const { state, retry } = useCaseStudy(card.slug, cache, onRefused);

  // What the sheet opened with arrives with the sheet itself, so its wrapper does not fade in a second
  // time. Anything shown afterwards does: another project, or a case study that arrives after its placeholder.
  const viewKey = `${card.slug}:${state.status === "ok" ? "study" : "pending"}`;
  const [openedKey] = useState(viewKey);
  const [hasSwitched, setHasSwitched] = useState(false);
  useEffect(() => {
    if (viewKey !== openedKey) setHasSwitched(true);
  }, [viewKey, openedKey]);
  const isOpening = !hasSwitched && viewKey === openedKey;

  // Freeze the page behind the sheet.
  useEffect(() => {
    const release = holdPageScroll();
    closeRef.current?.focus({ preventScroll: true });
    return release;
  }, []);

  const sheetLenis = useSheetLenis(scrollRef, contentRef);

  // Chapter jumps scroll the sheet, never the page behind it.
  const scrollToEl = useCallback(
    (el: HTMLElement, offset: number) => {
      const box = scrollRef.current;
      if (!box) return;
      // a pixel target, not the element: Lenis would also apply the global scroll-margin-top
      const top = box.scrollTop + el.getBoundingClientRect().top - box.getBoundingClientRect().top - offset;
      const lenis = sheetLenis.current;
      if (lenis) lenis.scrollTo(top);
      else box.scrollTo({ top });
    },
    [sheetLenis],
  );

  // New project → back to the top of the sheet. The button that asked for it may be about to leave
  // with the old case study: unless focus is in the bar (previous / next), it moves to the close button.
  const isFirstProject = useRef(true);
  useEffect(() => {
    const lenis = sheetLenis.current;
    if (lenis) lenis.scrollTo(0, { immediate: true, force: true });
    else scrollRef.current?.scrollTo({ top: 0 });
    if (isFirstProject.current) {
      isFirstProject.current = false;
      return;
    }
    if (!barRef.current?.contains(document.activeElement)) closeRef.current?.focus({ preventScroll: true });
  }, [card.slug, sheetLenis]);

  // The soft edge under the bar belongs to scrolled content: off at the top, on once the sheet moves.
  // A marker EDGE_SHOW_AFTER_PX down the content tells, through an IntersectionObserver, when it has
  // scrolled out of view: reading scrollTop in a scroll handler forced a layout on every frame.
  const [isScrolled, setIsScrolled] = useState(false);
  const edgeMarkerRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const box = scrollRef.current;
    const marker = edgeMarkerRef.current;
    if (!box || !marker) return;
    const io = new IntersectionObserver(
      ([entry]) => setIsScrolled(!entry.isIntersecting && entry.boundingClientRect.top < (entry.rootBounds?.top ?? 0)),
      { root: box },
    );
    io.observe(marker);
    return () => io.disconnect();
  }, []);

  // Escape closes; Tab stays inside.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") return onClose();
      if (e.key !== "Tab" || !panelRef.current) return;
      const items = panelRef.current.querySelectorAll<HTMLElement>("a[href], button:not([disabled]), input, textarea");
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  // "Try again" leaves the page with the notice it sits in: keep the keyboard focus in the sheet.
  const retryFromNotice = () => {
    closeRef.current?.focus({ preventScroll: true });
    retry();
  };

  return (
    <div className="fixed inset-0 z-[95]">
      <motion.div aria-hidden className="absolute inset-0 bg-ink/55" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.35 }} onClick={onClose} />
      <motion.div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="sheet-title"
        // Full-bleed: covers the whole viewport, no side/top inset and no rounded corners.
        className="absolute inset-0 flex flex-col bg-paper shadow-[0_-24px_80px_rgba(0,0,0,0.28)] dark:ring-1 dark:ring-line"
        initial={rm ? { opacity: 0 } : { transform: shiftY("100%") }}
        animate={rm ? { opacity: 1 } : { transform: AT_REST }}
        exit={rm ? { opacity: 0 } : { transform: shiftY("100%") }}
        transition={rm ? { duration: 0.15 } : SHEET_SPRING}
      >
        {/* the counter and the arrows only mean something with more than one project */}
        <SheetBar
          title={card.title[locale]}
          position={cards.length > 1 ? `${positionOf(cards, card.slug) + 1} ${t.of} ${cards.length}` : undefined}
          labels={t}
          onPrev={prev ? () => onNavigate(prev.slug) : undefined}
          onNext={next ? () => onNavigate(next.slug) : undefined}
          onClose={onClose}
          barRef={barRef}
          closeRef={closeRef}
        />

        {/* data-lenis-prevent keeps the page's Lenis out; the sheet runs its own (useSheetLenis). */}
        <div
          ref={scrollRef}
          data-lenis-prevent
          {...{ [SCROLL_LOCK_ALLOW_ATTR]: "" }}
          // isolate: everything in the scroller, the soft edge included, stays under the capsule bar
          className="isolate min-h-0 flex-1 overflow-y-auto overscroll-contain"
        >
          {/* The soft edge sits inside the scroller, pinned to its top, so the scrollbar is drawn over it.
              As an overlay on top of the scroller it would cover the scrollbar. Zero height: it takes no room. */}
          <div className="pointer-events-none sticky top-0 z-10 h-0">
            <ScrollEdge active={isScrolled} />
          </div>
          {/* bar clearance lives here, not on the scroller: scroller padding would shift the sticky chapter bar down */}
          <div ref={contentRef} className="relative pt-[calc(var(--sheet-bar)+var(--safe-top))]">
            <div ref={edgeMarkerRef} aria-hidden className="pointer-events-none absolute left-0 h-px w-px" style={{ top: EDGE_SHOW_AFTER_PX }} />
            {/* No `initial={false}` on AnimatePresence: it would cancel the entrance of everything inside
                the case study (headings, cards, the timeline) on the first open, not just this wrapper's. */}
            <AnimatePresence mode="wait">
              <motion.div
                key={viewKey}
                initial={rm || isOpening ? false : { opacity: 0, transform: shiftY(28) }}
                animate={{ opacity: 1, transform: AT_REST }}
                exit={
                  state.status === "ok"
                    ? rm ? { opacity: 0 } : { opacity: 0, transform: shiftY(-14) }
                    : { opacity: 0, transition: { duration: PENDING_EXIT_S } }
                }
                transition={{ duration: 0.4, ease: EASE }}
              >
                {state.status === "ok" ? (
                  <CaseStudyScrollProvider scrollTo={scrollToEl}>
                    <CaseStudy
                      project={state.project}
                      locale={locale}
                      headingLevel={2}
                      variant="sheet"
                      stickTop={SHEET_STICK_TOP_PX}
                      onNavigate={onNavigate}
                      previous={before ? access.resolve(before) : undefined}
                      next={after ? access.resolve(after) : undefined}
                      site={site}
                    />
                  </CaseStudyScrollProvider>
                ) : (
                  <CaseStudyPending card={card} locale={locale} status={state.status} onRetry={retryFromNotice} onClose={onClose} />
                )}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
