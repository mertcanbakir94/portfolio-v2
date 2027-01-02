"use client";

import { opticalMargin } from "@/lib/optical-margin";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import { AnimatePresence, motion, useMotionValueEvent, useScroll, type Variants } from "motion/react";
import { useReducedMotion } from "@/lib/use-reduced-motion";
import { AT_REST, EASE, shiftX } from "@/lib/motion";
import { NAV, sectionHref, socialsOf, type SectionId } from "@/lib/site";
import { inPageOrder } from "@/lib/home-order";
import type { Locale } from "@/lib/i18n/config";
import { useSiteContent, useSiteDict } from "@/components/providers/site-content";
import { LangSwitch } from "@/components/layout/lang-switch";
import { ThemeToggle } from "@/components/layout/theme-switch";
import { lockPageScroll, refreshBackdrop } from "@/lib/scroll-lock";
import { aboveLineRootMargin, activeItem, coveredPoints, lineRootMargin, type Span } from "@/lib/scroll-spy";
import { SocialIcon } from "@/components/ui/social-icon";
import { IconArrowDown, IconClose } from "@/components/ui/icons";

const MENU_ID = "site-menu";
const UNDERLINE_SPRING = { type: "spring" as const, stiffness: 420, damping: 36 };
/** Critically damped — the bar gathers into the slot without overshoot. */
const SLOT_SPRING = { type: "spring" as const, bounce: 0, duration: 0.55 };
/** Collapse after a short scroll; expand again only near the very top (hysteresis avoids flicker). */
const COMPACT_AT = 24;
const EXPAND_AT = 8;
/** Mobile menu: the panel wipes in from the right, its contents follow from the same side. */
const MENU_CLOSED = "inset(0px 0px 0px 100% round 28px 0px 0px 28px)";
const MENU_OPEN = "inset(0px 0px 0px 0% round 0px 0px 0px 0px)";
const ITEM_SHIFT_PX = 48;
const ITEM_DELAY = 0.18;
const ITEM_STAGGER = 0.05;
const ITEM_ENTER_S = 0.6;
const ITEM_EXIT_S = 0.3;

const PANEL_WIPE: Variants = { closed: { clipPath: MENU_CLOSED }, open: { clipPath: MENU_OPEN } };
const PANEL_FADE: Variants = { closed: { opacity: 0 }, open: { opacity: 1 } };
/** Items follow the panel's label: in staggered by index (`custom`), out together to the right. */
const ITEM_VARIANTS: Variants = {
  closed: { opacity: 0, transform: shiftX(ITEM_SHIFT_PX), transition: { duration: ITEM_EXIT_S, ease: EASE } },
  open: (i: number) => ({
    opacity: 1,
    transform: AT_REST,
    transition: { duration: ITEM_ENTER_S, ease: EASE, delay: ITEM_DELAY + i * ITEM_STAGGER },
  }),
};

/*
 * Geometry shared by the bar and the open menu's top row, so the name, the language
 * switch and the menu/close button stay exactly where they are when the menu opens.
 */
const rowCls = (compact: boolean) =>
  compact
    ? "mt-2.5 h-[var(--slot-h)] max-w-[880px] pl-6 pr-2.5 max-md:pl-5 max-md:pr-2"
    : "mt-0 h-[var(--header-h)] max-w-full px-0";
/** The menu and close buttons share one 44px box; at the top it hangs past the edge so the icon lines up with it. */
const toggleBoxCls = (compact: boolean) => `h-11 w-11 shrink-0 rounded-full ${compact ? "" : "-mr-2.5"}`;
const NAME_CLS = "block whitespace-nowrap py-2.5 text-[1.05rem] font-semibold tracking-tight";

export function Header({ locale }: { locale: Locale }) {
  const t = useSiteDict(locale);
  const { site, order } = useSiteContent();
  const nav = inPageOrder(NAV, order);
  const socials = socialsOf(site);
  const [open, setOpen] = useState(false);
  const { active, select } = useActiveSection(locale);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const slotRef = useRef<HTMLDivElement>(null);
  const firstLinkRef = useRef<HTMLAnchorElement>(null);
  const rm = useReducedMotion();
  const compact = useCompactOnScroll();

  const close = useCallback(() => {
    setOpen(false);
    triggerRef.current?.focus();
  }, []);

  // Lock scroll, move focus in, trap Tab, close on Escape.
  useEffect(() => {
    if (!open) return;
    const unlock = lockPageScroll();
    firstLinkRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") return close();
      if (e.key !== "Tab") return;
      const items = document.getElementById(MENU_ID)?.querySelectorAll<HTMLElement>("a[href], button:not([disabled])");
      if (!items?.length) return;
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
    return () => {
      unlock();
      window.removeEventListener("keydown", onKey);
      refreshBackdrop(slotRef.current); // iOS: drop any stale copy of the glass blur
    };
  }, [open, close]);

  const slotTransition = rm ? { duration: 0 } : SLOT_SPRING;
  // The floating slot is dark on light pages and turns light over dark surfaces, so its edge always reads.
  // In the dark theme both are the same smoked glass (globals.css) and the themed text colours are light on it.
  const onDark = useOnDarkSurface(slotRef, compact);
  const darkUi = compact && !onDark;
  const fg = darkUi ? "text-white" : "text-fg";
  // on the translucent light glass (over dark surfaces) inactive links need a little more ink to stay legible
  const muted = darkUi
    ? "text-white/60 hover:text-white"
    : compact && onDark
      ? "text-fg/75 hover:text-fg"
      : "text-fg/60 hover:text-fg";
  const bar = darkUi ? "bg-white" : "bg-fg";

  return (
    <>
      {/* Top of the page: an open bar on the grid. After a short scroll it gathers into a floating slot. */}
      {/* layoutRoot: the bar is position:fixed, so its layout animations must not include page scroll.
          Without it, iOS Safari's scroll/toolbar jump during the menu's scroll lock got measured as a
          move, leaving the bar shifted with a stray blur layer. */}
      <motion.header layoutRoot className="pointer-events-none fixed inset-x-0 top-0 z-50 pt-[var(--safe-top)]">
        <div className="contain frame">
          <motion.div
            ref={slotRef}
            layout
            layoutDependency={compact}
            transition={slotTransition}
            data-compact={compact}
            data-tone={onDark ? "light" : "dark"}
            style={{ borderRadius: 999 }}
            className={`nav-slot pointer-events-auto mx-auto grid grid-cols-[1fr_auto_1fr] items-center gap-4 ${fg} ${rowCls(compact)}`}
          >
            {/* equal 1fr side columns keep the links on the true centre of the bar, whatever the side widths */}
            <motion.div layout="position" layoutDependency={compact} transition={slotTransition} className="col-start-1 min-w-0 justify-self-start">
              <Link
                href={`/${locale}`}
                className={NAME_CLS}
                aria-label={`${site.name}, ${t.header.home}`}
              >
                {site.name}
              </Link>
            </motion.div>

            <motion.nav
              layout="position"
              layoutDependency={compact}
              transition={slotTransition}
              aria-label="Main"
              className={`hidden items-center md:flex ${compact ? "gap-6" : "gap-8"}`}
            >
              {nav.map((id) => {
                const isActive = active === id;
                return (
                  <Link
                    key={id}
                    href={sectionHref(locale, id)}
                    onClick={() => select(id)}
                    aria-current={isActive ? "location" : undefined}
                    className={`relative whitespace-nowrap py-2.5 text-sm tracking-tight transition-colors duration-300 ${isActive ? fg : muted}`}
                  >
                    {t.nav[id]}
                    {isActive && (
                      <motion.span
                        layoutId="nav-underline"
                        transition={rm ? { duration: 0 } : UNDERLINE_SPRING}
                        aria-hidden
                        className="absolute inset-x-0 bottom-0.5 h-[2px] rounded-full bg-accent"
                      />
                    )}
                  </Link>
                );
              })}
            </motion.nav>

            <motion.div layout="position" layoutDependency={compact} transition={slotTransition} className="col-start-3 flex items-center gap-2 justify-self-end">
              {/* on phones it is in the menu */}
              <ThemeToggle locale={locale} tone={darkUi ? "dark" : "light"} className="hidden h-10 w-10 md:grid" />
              <LangSwitch locale={locale} tone={darkUi ? "dark" : "light"} />
              <Link
                href={sectionHref(locale, "contact")}
                onClick={() => select("contact")}
                className={`hidden min-h-10 items-center gap-2 whitespace-nowrap rounded-full px-4 text-sm font-medium transition-[background-color,color,transform] duration-300 active:scale-95 md:inline-flex ${
                  darkUi ? "bg-white text-ink hover:bg-white/85" : "bg-solid text-on-solid hover:bg-solid-hover"
                }`}
              >
                {t.header.cta}
                <IconArrowDown className="h-4 w-4" />
              </Link>
              <button
                ref={triggerRef}
                type="button"
                onClick={() => setOpen(true)}
                aria-expanded={open}
                aria-controls={MENU_ID}
                className={`group flex flex-col items-end justify-center gap-1.5 px-2.5 md:hidden ${toggleBoxCls(compact)}`}
              >
                <span className="sr-only">{t.header.openMenu}</span>
                <span aria-hidden className={`block h-[2px] w-6 transition-colors duration-300 ${bar}`} />
                <span aria-hidden className={`block h-[2px] w-4 transition-colors duration-300 ${bar}`} />
              </button>
            </motion.div>
          </motion.div>
        </div>
      </motion.header>

      <AnimatePresence>
        {open && (
          <motion.div
            id={MENU_ID}
            role="dialog"
            aria-modal="true"
            aria-label={t.header.menu}
            className="fixed inset-0 z-[90] flex flex-col bg-ink pt-[var(--safe-top)] text-white"
            // Wipes in from the right edge (rounded leading edge) and leaves the same way.
            // Variant labels propagate to the items, so reopening mid-close replays their entrance.
            variants={rm ? PANEL_FADE : PANEL_WIPE}
            initial="closed"
            animate="open"
            exit="closed"
            transition={{ duration: rm ? 0.15 : 0.6, ease: EASE }}
          >
            {/* Mirrors the bar underneath (same wrappers and row classes), so nothing shifts. */}
            <div className="contain frame shrink-0">
              <div className={`mx-auto flex items-center justify-between gap-4 ${rowCls(compact)}`}>
                <span className={`shrink-0 ${NAME_CLS}`}>{site.name}</span>
                <div className="flex items-center gap-2">
                  <LangSwitch locale={locale} tone="dark" />
                  <button
                    type="button"
                    onClick={close}
                    aria-label={t.header.close}
                    className={`grid place-items-center bg-white/10 transition-[background-color,transform] duration-300 hover:bg-white/15 active:scale-90 ${toggleBoxCls(compact)}`}
                  >
                    <IconClose className="h-5 w-5" />
                  </button>
                </div>
              </div>
            </div>

            {/* Links sit low on the screen, within thumb reach. */}
            <nav aria-label="Mobile" className="frame flex flex-1 flex-col justify-end pb-10">
              <ol className="border-t border-line">
                {nav.map((id, i) => {
                  const isActive = active === id;
                  return (
                    <motion.li
                      key={id}
                      className="border-b border-line"
                      variants={rm ? undefined : ITEM_VARIANTS}
                      custom={i}
                    >
                      <Link
                        ref={i === 0 ? firstLinkRef : undefined}
                        href={sectionHref(locale, id)}
                        onClick={() => {
                          select(id);
                          setOpen(false);
                        }}
                        aria-current={isActive ? "location" : undefined}
                        className={`display flex items-center justify-between gap-4 py-5 text-h1 font-semibold leading-[1.05] transition-colors duration-300 hover:text-white ${
                          isActive ? "text-white" : "text-white/70"
                        }`}
                        style={opticalMargin(t.nav[id])}
                      >
                        {t.nav[id]}
                        <span
                          aria-hidden
                          className={`font-mono text-xs font-medium tracking-normal tabular ${isActive ? "text-accent" : "text-white/35"}`}
                        >
                          {String(i + 1).padStart(2, "0")}
                        </span>
                      </Link>
                    </motion.li>
                  );
                })}
              </ol>
            </nav>

            <motion.div
              className="frame flex shrink-0 flex-col gap-2.5 pb-[max(1.25rem,env(safe-area-inset-bottom))]"
              variants={rm ? undefined : ITEM_VARIANTS}
              custom={nav.length}
            >
              {/* the theme sits beside the main button: in thumb reach, and the top row stays free on narrow phones */}
              <div className="flex gap-2.5">
                <Link
                  href={sectionHref(locale, "contact")}
                  onClick={() => {
                    select("contact");
                    setOpen(false);
                  }}
                  className="flex min-h-14 flex-1 items-center justify-between rounded-full bg-white pl-6 pr-2 text-base font-medium text-ink transition-[background-color,transform] duration-300 hover:bg-white/90 active:scale-[0.98]"
                >
                  {t.header.cta}
                  <span aria-hidden className="grid h-10 w-10 place-items-center rounded-full bg-ink text-white">
                    <IconArrowDown className="h-4 w-4" />
                  </span>
                </Link>
                <ThemeToggle locale={locale} tone="dark" className="grid h-14 w-14 ring-1 ring-inset ring-white/10" />
              </div>

              <ul aria-label={t.footer.elsewhere} className="grid grid-cols-3 gap-2.5">
                {socials.map((s) => (
                  <li key={s.key}>
                    <a
                      href={s.href}
                      aria-label={s.external ? `${s.label[locale]} ${t.footer.newTab}` : undefined}
                      className="flex min-h-12 items-center justify-center gap-2 rounded-full bg-white/[0.07] text-sm font-medium text-white/80 ring-1 ring-inset ring-white/10 transition-[background-color,color,transform] duration-300 hover:bg-white/12 hover:text-white active:scale-95"
                      {...(s.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                    >
                      <SocialIcon name={s.key} className="h-4 w-4" />
                      {s.label[locale]}
                    </a>
                  </li>
                ))}
              </ul>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

/** The sections with a nav item. While another one is on screen, the item of the last one above it stays lit. */
const isNavSection = (id: string): id is SectionId => (NAV as string[]).includes(id);
/** A section becomes active once its top passes this line (fraction of the viewport height). */
const ACTIVE_LINE = 0.4;
/** After a nav click, keep the clicked item while the page scrolls past the sections in between. */
const CLICK_LOCK_MS = 1300;

interface ActiveSection {
  active: SectionId | null;
  select: (id: SectionId) => void;
}

/**
 * Tracks which home section is being read (home page only).
 * The last section whose top has crossed the activation line wins, and the last item wins at the
 * very bottom of the page (contact may be too short to reach the line).
 * No layout reads on scroll frames: an IntersectionObserver whose root runs from far above the page
 * down to the activation line reports, for each section, whether its top has passed the line. It is
 * a region rather than a line so that a section jumped over in one frame (an anchor jump) still counts.
 * The page height is cached by a ResizeObserver.
 */
function useActiveSection(locale: Locale): ActiveSection {
  const pathname = usePathname();
  const isHome = pathname === `/${locale}`;
  const [active, setActive] = useState<SectionId | null>(null);
  const lockUntil = useRef(0);
  const sections = useRef<{ el: Element; item: SectionId; passed: boolean }[]>([]);
  const pageHeight = useRef(0);
  const { scrollY } = useScroll();

  const update = useCallback(() => {
    if (!isHome) {
      setActive(null);
      return;
    }
    if (performance.now() < lockUntil.current) return;
    const atBottom = window.innerHeight + window.scrollY >= pageHeight.current - 2;
    setActive(activeItem(sections.current, atBottom));
  }, [isHome]);

  useMotionValueEvent(scrollY, "change", update);

  useEffect(() => {
    if (!isHome) {
      sections.current = [];
      update();
      return;
    }
    const html = document.documentElement;
    let io: IntersectionObserver | null = null;
    const observe = () => {
      io?.disconnect();
      const line = window.innerHeight * ACTIVE_LINE;
      sections.current = [...document.querySelectorAll<HTMLElement>("main section[id]")]
        .flatMap((el) => (isNavSection(el.id) ? [{ el, item: el.id, passed: false }] : []));
      io = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            const s = sections.current.find((x) => x.el === entry.target);
            if (s) s.passed = entry.isIntersecting;
          }
          update();
        },
        { rootMargin: aboveLineRootMargin(line, window.innerHeight) },
      );
      sections.current.forEach((s) => io?.observe(s.el));
    };
    const ro = new ResizeObserver(() => {
      pageHeight.current = html.scrollHeight;
      update();
    });
    ro.observe(html);
    observe();
    window.addEventListener("resize", observe);
    return () => {
      io?.disconnect();
      ro.disconnect();
      window.removeEventListener("resize", observe);
    };
  }, [isHome, update]);

  const select = useCallback(
    (id: SectionId) => {
      setActive(id);
      lockUntil.current = performance.now() + CLICK_LOCK_MS;
      window.setTimeout(update, CLICK_LOCK_MS + 50); // settle on the real position afterwards
    },
    [update],
  );

  return { active, select };
}

const DARK_SURFACE_SELECTOR = '[data-surface="dark"]';
/** Where along the bar's width the surface underneath is sampled. */
const SAMPLE_POINTS = [0.1, 0.3, 0.5, 0.7, 0.9];
/** Light style once this many samples are over a dark surface (40% of the bar). */
const MIN_DARK_POINTS = 2;
/** Measure the slot again once its compact layout animation has settled (SLOT_SPRING is 0.55s). */
const SLOT_SETTLE_MS = 650;

/**
 * True while the floating slot sits over an element marked data-surface="dark"
 * (hero, dark panels, dark cards); always false while the bar is open at the top.
 * An IntersectionObserver watches a 1px line through the slot's centre: it reports each dark
 * surface that covers the line and where, so scrolling costs no layout reads. The surfaces are
 * collected again when the page's content changes (route change, filtered work grid, case study).
 */
function useOnDarkSurface(slotRef: RefObject<HTMLDivElement | null>, enabled: boolean): boolean {
  const pathname = usePathname();
  const [onDark, setOnDark] = useState(false);

  useEffect(() => {
    const slot = slotRef.current;
    if (!enabled || !slot) {
      setOnDark(false);
      return;
    }
    const covering = new Map<Element, Span>();
    let bar = { left: 0, width: 0 };
    let io: IntersectionObserver | null = null;
    let rescan = 0;
    let settle = 0;

    const evaluate = () => setOnDark(coveredPoints(covering.values(), bar.left, bar.width, SAMPLE_POINTS) >= MIN_DARK_POINTS);
    const observeAll = () => {
      if (!io) return;
      const seen = new Set<Element>();
      document.querySelectorAll(DARK_SURFACE_SELECTOR).forEach((el) => {
        seen.add(el);
        io?.observe(el); // observing an element twice is a no-op
      });
      for (const el of [...covering.keys()]) {
        if (seen.has(el)) continue;
        io.unobserve(el);
        covering.delete(el);
      }
      evaluate();
    };
    const setup = () => {
      io?.disconnect();
      covering.clear();
      const r = slot.getBoundingClientRect(); // once per setup, never per scroll frame
      bar = { left: r.left, width: r.width };
      io = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (entry.isIntersecting) covering.set(entry.target, { left: entry.intersectionRect.left, right: entry.intersectionRect.right });
            else covering.delete(entry.target);
          }
          evaluate();
        },
        { rootMargin: lineRootMargin(r.top + r.height / 2, window.innerHeight) },
      );
      observeAll();
    };
    // New or removed surfaces: batch React's DOM changes into one rescan per frame.
    const mo = new MutationObserver(() => {
      cancelAnimationFrame(rescan);
      rescan = requestAnimationFrame(observeAll);
    });
    mo.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["data-surface"] });

    setup();
    settle = window.setTimeout(setup, SLOT_SETTLE_MS);
    window.addEventListener("resize", setup);
    return () => {
      io?.disconnect();
      mo.disconnect();
      cancelAnimationFrame(rescan);
      window.clearTimeout(settle);
      window.removeEventListener("resize", setup);
    };
  }, [enabled, slotRef, pathname]);

  return onDark;
}

/** True once the page has scrolled a little past the top. */
function useCompactOnScroll(): boolean {
  const { scrollY } = useScroll();
  const [compact, setCompact] = useState(false);

  useEffect(() => {
    setCompact(window.scrollY > COMPACT_AT); // restored scroll position on reload
  }, []);

  useMotionValueEvent(scrollY, "change", (y) => {
    setCompact((was) => (was ? y > EXPAND_AT : y > COMPACT_AT));
  });

  return compact;
}
