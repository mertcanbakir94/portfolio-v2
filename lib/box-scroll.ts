/** On <html> when the page scrolls inside <body> instead of as a whole (see needsBoxScroll). */
export const BOX_SCROLL_ATTR = "data-box-scroll";

/**
 * In the panel, iPhones scroll the page inside <body>, a box of its own, while the page itself stands still.
 * Once iOS WebKit is scrolling the page itself, a second finger zooms it whatever the page says; measured on the
 * owner's iPhone (iOS 27.3, 2026-12-26) the page went to 5x, and with a scrolling box it never zoomed.
 * The site does not do this: Safari only shrinks its address bar for a page that scrolls as a whole, and the owner
 * wants that there. It relies on <ZoomLock /> bringing a zoomed page back.
 * Every browser on an iPhone is WebKit and says "iPhone". An iPad calls itself a Mac and scrolls as before.
 */
export function needsBoxScroll(userAgent: string | null): boolean {
  return /\b(iPhone|iPod)\b/.test(userAgent ?? "");
}
