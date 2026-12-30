import type { Viewport } from "next";

/**
 * No zooming on phones, on the site and in the panel (the owner's choice, 2026-12-26). The meta tag stops
 * Android's pinch and the zoom iOS makes when a small field is focused; iOS ignores it for pinching, so
 * the two stylesheets set `touch-action` on every element and <ZoomLock /> cancels the gesture as well.
 */
export const LOCKED_VIEWPORT: Viewport = { width: "device-width", initialScale: 1, maximumScale: 1, userScalable: false };
