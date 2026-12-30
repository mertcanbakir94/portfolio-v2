import { BOX_SCROLL_ATTR } from "@/lib/box-scroll";

/** The box the page scrolls in, or null where the page itself scrolls. Browser only. */
export function pageScroller(): HTMLElement | null {
  return document.documentElement.hasAttribute(BOX_SCROLL_ATTR) ? document.body : null;
}
