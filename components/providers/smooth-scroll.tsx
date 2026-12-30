"use client";

import { useEffect } from "react";
import Lenis from "lenis";
import { MotionConfig, cancelFrame, frame, type FrameData } from "motion/react";

let instance: Lenis | null = null;

/** Scroll feel shared by the page and the case-study sheet. */
export function lenisFeel() {
  return {
    duration: 1.1,
    easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    smoothWheel: true,
    // driven by Motion's frame loop (driveLenis), not a loop of its own
    autoRaf: false,
  };
}

/**
 * Run Lenis inside Motion's frame loop, before Motion reads the scroll position and renders.
 * With two separate requestAnimationFrame loops, the scroll-linked animations (hero, header,
 * footer) could read a position one frame old and then move again: the judder Safari showed.
 * Returns the function that stops it.
 */
export function driveLenis(lenis: Lenis): () => void {
  const step = ({ timestamp }: FrameData) => lenis.raf(timestamp);
  frame.update(step, true);
  return () => cancelFrame(step);
}

/** Shared Lenis instance (null when reduced motion is on or before mount). */
export function getLenis(): Lenis | null {
  return instance;
}

/** Lenis-powered smooth scrolling + smooth same-page anchor navigation. */
export default function SmoothScroll({
  children,
}: {
  children: React.ReactNode;
}) {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // Every browser, Safari included (native scrolling there felt worse). Safari runs
    // requestAnimationFrame at 60Hz by default, so Lenis tops out at a steady 60fps there.
    const lenis: Lenis | null = new Lenis(lenisFeel());
    instance = lenis;
    const stopDriving = lenis ? driveLenis(lenis) : () => {};

    const onClick = (e: MouseEvent) => {
      if (
        e.defaultPrevented ||
        e.metaKey ||
        e.ctrlKey ||
        e.shiftKey ||
        e.button !== 0
      )
        return;
      const a = (e.target as HTMLElement).closest<HTMLAnchorElement>(
        'a[href*="#"]',
      );
      if (!a) return;
      const url = new URL(a.href, window.location.href);
      if (url.pathname !== window.location.pathname) return; // other page or locale: let Next handle it
      const hash = url.hash.slice(1);
      const el = hash ? document.getElementById(hash) : null;
      if (!el) return;
      e.preventDefault();
      // Next frame: a link inside the mobile menu closes it on this click, and the
      // menu only restarts Lenis once React commits. `force` covers a missed frame.
      // No offset: Lenis honours the CSS scroll-margin-top under the header ([id] in globals.css).
      requestAnimationFrame(() => {
        if (lenis) lenis.scrollTo(el, { force: true });
        else el.scrollIntoView({ behavior: "smooth", block: "start" }); // honours scroll-margin-top too
      });
      history.replaceState(
        null,
        "",
        `${window.location.pathname}${window.location.search}#${hash}`,
      );
      // move focus for keyboard and screen-reader users
      el.setAttribute("tabindex", "-1");
      el.focus({ preventScroll: true });
    };
    // Capture phase: next/link calls preventDefault in its own click handler and then
    // jumps instantly, so a bubbling listener never got to run for <Link> anchors.
    // Claiming the click first makes Link skip its navigation (it bails on defaultPrevented).
    document.addEventListener("click", onClick, { capture: true });

    return () => {
      stopDriving();
      document.removeEventListener("click", onClick, { capture: true });
      lenis?.destroy();
      instance = null;
    };
  }, []);

  // reducedMotion="user": with the device's Reduce Motion on, Motion drops transform/layout
  // animations site-wide (opacity fades stay). Decided at runtime, so it never affects hydration.
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
