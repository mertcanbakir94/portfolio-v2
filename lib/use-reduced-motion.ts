"use client";

import { useSyncExternalStore } from "react";

const QUERY = "(prefers-reduced-motion: reduce)";

function subscribe(onChange: () => void): () => void {
  const mq = window.matchMedia(QUERY);
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
}

const getSnapshot = (): boolean => window.matchMedia(QUERY).matches;
/** The server can't know the device setting; hydration must start from the same value. */
const getServerSnapshot = (): boolean => false;

/**
 * Hydration-safe "prefers reduced motion".
 *
 * Motion's own useReducedMotion reads the device setting during the first client
 * render, while the server always renders as "not reduced" — so a phone with
 * Reduce Motion on hydrated different attributes than the server sent (a React
 * hydration error). This returns false on the server and during hydration, then
 * the real value right after, and keeps following the setting.
 * Motion-level animation reduction is also handled globally by MotionConfig.
 */
export function useReducedMotion(): boolean {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
