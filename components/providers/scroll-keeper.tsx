"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { pageScroller } from "@/lib/page-scroll";

const KEY_PREFIX = "scroll:";
const SAVE_MS = 120;
/** How long a page may take to grow tall enough for the place it is put back to. */
const RESTORE_MS = 1500;

const place = () => KEY_PREFIX + location.pathname + location.search;

function savedTop(): number {
  try {
    return Number(sessionStorage.getItem(place())) || 0;
  } catch {
    return 0; // storage is blocked: the page just starts at the top
  }
}

function saveTop(top: number): void {
  try {
    sessionStorage.setItem(place(), String(Math.round(top)));
  } catch {
    // storage is blocked or full: only the place on the page is lost
  }
}

/** Puts the box back to `top`, trying again while the page is still growing. Returns the function that gives up. */
function restore(box: HTMLElement, top: number): () => void {
  const until = performance.now() + RESTORE_MS;
  let frame = 0;
  const step = () => {
    box.scrollTop = top;
    if (Math.abs(box.scrollTop - top) > 1 && performance.now() < until) frame = requestAnimationFrame(step);
  };
  const stop = () => cancelAnimationFrame(frame);
  step();
  box.addEventListener("touchstart", stop, { once: true, passive: true });
  return () => {
    stop();
    box.removeEventListener("touchstart", stop);
  };
}

/**
 * What a browser does by itself for a page that scrolls as a whole, for one that scrolls in a box (lib/box-scroll.ts):
 * a new page starts at the top, and Back, Forward and a reload return to where the visitor was.
 */
export function ScrollKeeper() {
  const pathname = usePathname();
  const wentBack = useRef(false);
  const last = useRef<{ page: Element | null } | null>(null);

  useEffect(() => {
    const box = pageScroller();
    if (!box) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const save = () => saveTop(box.scrollTop);
    const onScroll = () => {
      clearTimeout(timer);
      timer = setTimeout(save, SAVE_MS);
    };
    const onPop = () => {
      clearTimeout(timer); // the address has changed already: this place belongs to the page being left
      wentBack.current = true;
    };
    box.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("pagehide", save);
    window.addEventListener("popstate", onPop);
    return () => {
      clearTimeout(timer);
      box.removeEventListener("scroll", onScroll);
      window.removeEventListener("pagehide", save);
      window.removeEventListener("popstate", onPop);
    };
  }, []);

  useEffect(() => {
    const box = pageScroller();
    if (!box) return;
    const now = { page: document.querySelector("main")?.firstElementChild ?? null };
    const before = last.current;
    const isBack = wentBack.current;
    last.current = now;
    wentBack.current = false;

    if (!before) {
      const entry = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
      return entry && entry.type !== "navigate" ? restore(box, savedTop()) : undefined;
    }
    if (before.page === now.page) return; // only the address changed
    if (isBack) return restore(box, savedTop());
    if (!location.hash) box.scrollTop = 0;
  }, [pathname]);

  return null;
}
