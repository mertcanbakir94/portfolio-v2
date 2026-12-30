"use client";

import { useEffect } from "react";
import { isZoomed, resetSteps } from "@/lib/zoom-reset";

/** Safari's own pinch events; no other browser sends them. */
const GESTURES = ["gesturestart", "gesturechange"] as const;
/** How long the scale has to hold still before the page goes back to its own size. */
const SETTLE_MS = 200;
/** Safari ignores a reset while its own zoom is still settling, so it is asked again, this often and this many times. */
const RETRY_MS = 400;
const MAX_TRIES = 8;

/**
 * Cancels pinch zoom in Safari on touch screens (see lib/viewport.ts). A Mac's trackpad and ⌘+ still zoom.
 *
 * Safari stops listening to the page once it is scrolling, so a second finger put down in mid-scroll can still
 * zoom. Then the page is put back to its own size, and until it is there the lock is off (`data-zoomed` in the
 * two stylesheets): a page that got zoomed must never be stuck that way.
 */
export function ZoomLock() {
  useEffect(() => {
    const viewport = window.visualViewport;
    if (!("ontouchstart" in window) || !viewport) return;
    let settle: ReturnType<typeof setTimeout> | undefined;
    let fingers = 0;

    const cancel = (event: Event) => {
      if (!isZoomed(viewport.scale)) event.preventDefault();
    };
    const reset = (tries = 1) => {
      const meta = document.querySelector<HTMLMetaElement>('meta[name="viewport"]');
      if (!meta || fingers > 0 || !isZoomed(viewport.scale)) return; // with a finger down it would not hold; its lifting asks again
      for (const content of resetSteps(viewport.scale, meta.content)) meta.content = content;
      if (tries < MAX_TRIES) settle = setTimeout(() => reset(tries + 1), RETRY_MS);
    };
    const onScale = () => {
      clearTimeout(settle);
      const zoomed = isZoomed(viewport.scale);
      document.documentElement.toggleAttribute("data-zoomed", zoomed);
      if (zoomed) settle = setTimeout(() => reset(), SETTLE_MS);
    };

    const onTouchStart = (event: TouchEvent) => {
      fingers = event.touches.length;
      if (fingers > 1) cancel(event);
    };
    const onTouchEnd = (event: TouchEvent) => {
      fingers = event.touches.length;
      onScale();
    };

    onScale(); // a page brought back from history can start out zoomed
    viewport.addEventListener("resize", onScale);
    for (const name of GESTURES) document.addEventListener(name, cancel, { passive: false });
    document.addEventListener("touchstart", onTouchStart, { passive: false });
    document.addEventListener("touchend", onTouchEnd);
    document.addEventListener("touchcancel", onTouchEnd);
    return () => {
      clearTimeout(settle);
      viewport.removeEventListener("resize", onScale);
      for (const name of GESTURES) document.removeEventListener(name, cancel);
      document.removeEventListener("touchstart", onTouchStart);
      document.removeEventListener("touchend", onTouchEnd);
      document.removeEventListener("touchcancel", onTouchEnd);
      document.documentElement.removeAttribute("data-zoomed");
    };
  }, []);

  return null;
}
