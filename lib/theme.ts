/* ============================================================
   Light and dark theme of the public site. The theme is an
   attribute on <html>; app/globals.css gives the themed colour
   tokens a second set of values under it. (The panel has a theme
   of its own: app/panel/panel.css.)
   - A visitor who chose a theme keeps it (localStorage).
   - Everyone else gets the theme of their device.
   ============================================================ */

export type Theme = "light" | "dark";

export const THEME_ATTR = "data-theme";
export const THEME_STORAGE_KEY = "theme";
const DEVICE_DARK_QUERY = "(prefers-color-scheme: dark)";
/** Present while the theme changes: every colour flips at once instead of each at its own pace (globals.css). */
const SWITCHING_ATTR = "data-theme-switching";

/**
 * Runs in <head> before the first paint, so a dark page never flashes white. The pages are prerendered and
 * cannot know the visitor's theme. Changing one character changes the hash below (tests/unit/site-theme.test.ts).
 */
export const THEME_SCRIPT = `(function(){var s;try{s=localStorage.getItem("${THEME_STORAGE_KEY}")}catch(e){}document.documentElement.setAttribute("${THEME_ATTR}",s==="dark"||(s!=="light"&&matchMedia("${DEVICE_DARK_QUERY}").matches)?"dark":"light")})()`;

/** Lets the script above run under the nonce policy of the case studies (lib/site-csp.ts); a layout that is prerendered cannot pass a nonce. */
export const THEME_SCRIPT_HASH = "sha256-Fg7/Hc5EdezY+dWvA+5sX8wSKCnlsbc4eYfsJF6HrHg=";

function savedTheme(): Theme | null {
  try {
    const value = localStorage.getItem(THEME_STORAGE_KEY);
    return value === "dark" || value === "light" ? value : null;
  } catch {
    return null; // storage blocked: the choice lasts until the page is reloaded
  }
}

function preferredTheme(): Theme {
  return savedTheme() ?? (window.matchMedia(DEVICE_DARK_QUERY).matches ? "dark" : "light");
}

export function currentTheme(): Theme {
  return document.documentElement.getAttribute(THEME_ATTR) === "dark" ? "dark" : "light";
}

function apply(theme: Theme): void {
  const html = document.documentElement;
  if (html.getAttribute(THEME_ATTR) === theme) return;
  html.setAttribute(SWITCHING_ATTR, "");
  html.setAttribute(THEME_ATTR, theme);
  void getComputedStyle(html).color; // the new colours are resolved while transitions are off
  requestAnimationFrame(() => html.removeAttribute(SWITCHING_ATTR));
}

/** The visitor's own choice: kept for the next visit, and faded in where the browser can and motion is welcome. */
export function chooseTheme(theme: Theme): void {
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // storage blocked: see savedTheme
  }
  const canFade = "startViewTransition" in document && !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (canFade) document.startViewTransition(() => apply(theme));
  else apply(theme);
}

/** Calls back whenever the theme on the page changes, whatever changed it. */
export function subscribeToTheme(onChange: () => void): () => void {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: [THEME_ATTR] });
  return () => observer.disconnect();
}

/**
 * Keeps <html> on the right theme after the first paint: follows the device until the visitor chooses, follows
 * a choice made in another tab, and puts the attribute back when a language change makes React rebuild <html>.
 */
export function keepTheme(): () => void {
  const html = document.documentElement;
  const last = { theme: html.hasAttribute(THEME_ATTR) ? currentTheme() : preferredTheme() };
  const restore = () => {
    if (html.hasAttribute(THEME_ATTR)) last.theme = currentTheme();
    else apply(savedTheme() ?? last.theme);
  };
  const follow = () => apply(preferredTheme());
  const onStorage = (event: StorageEvent) => {
    if (event.key === THEME_STORAGE_KEY || event.key === null) follow();
  };
  restore();
  const stopWatching = subscribeToTheme(restore);
  const device = window.matchMedia(DEVICE_DARK_QUERY);
  device.addEventListener("change", follow);
  window.addEventListener("storage", onStorage);
  return () => {
    stopWatching();
    device.removeEventListener("change", follow);
    window.removeEventListener("storage", onStorage);
  };
}
