/* Page scroll lock for overlays (mobile menu, case-study sheet). */
import { getLenis } from "@/components/providers/smooth-scroll";

/** Elements inside this keep native touch scrolling while the page is locked (e.g. the sheet's scroller). */
export const SCROLL_LOCK_ALLOW_ATTR = "data-scroll-lock-allow";

/**
 * Locks the page behind an overlay; returns the unlock function.
 *
 * Touch devices: blocks touchmove outside allowed scrollers and leaves `overflow`
 * alone. Toggling `overflow: hidden` on <html> (ours or Lenis's `lenis-stopped`) makes
 * iOS WebKit recompute the viewport, and the backdrop-filter layers of fixed elements
 * (the glass nav bar) stay painted at a stale position until the page is reloaded.
 *
 * Mouse/trackpad: stops Lenis and hides overflow, keeping the scrollbar gutter.
 */
export function lockPageScroll(): () => void {
  if (window.matchMedia("(pointer: coarse)").matches) {
    const onTouchMove = (e: TouchEvent) => {
      const target = e.target as Element | null;
      if (target?.closest?.(`[${SCROLL_LOCK_ALLOW_ATTR}]`)) return; // overscroll-behavior keeps it from chaining to the page
      e.preventDefault();
    };
    document.addEventListener("touchmove", onTouchMove, { passive: false });
    return () => document.removeEventListener("touchmove", onTouchMove);
  }

  const lenis = getLenis();
  lenis?.stop();
  const html = document.documentElement;
  const scrollbar = window.innerWidth - html.clientWidth;
  html.style.overflow = "hidden";
  if (scrollbar > 0) html.style.paddingRight = `${scrollbar}px`;
  return () => {
    lenis?.start();
    html.style.overflow = "";
    html.style.paddingRight = "";
  };
}

/**
 * Makes WebKit rebuild an element's backdrop-filter layer (drop it for one frame).
 * Insurance after overlays close: iOS can leave a stale copy of the blur behind.
 */
export function refreshBackdrop(el: HTMLElement | null): void {
  if (!el) return;
  el.style.setProperty("-webkit-backdrop-filter", "none");
  el.style.setProperty("backdrop-filter", "none");
  requestAnimationFrame(() => {
    el.style.removeProperty("-webkit-backdrop-filter");
    el.style.removeProperty("backdrop-filter");
  });
}
