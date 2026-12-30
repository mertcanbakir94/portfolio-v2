/* ============================================================
   Content-Security-Policy for the public site (the panel has its
   own in lib/cms/routing.ts). Two policies:
   - Case studies and the 404 page are rendered per request: proxy.ts
     sets a policy with a fresh nonce, Next puts the nonce on its own
     scripts, and the pages put it on their inline scripts (x-nonce).
     The theme script in the shared layout is allowed by its hash.
   - The home page is prerendered, so visitors get it from the CDN
     without waiting for a server to wake up. Prerendered HTML cannot
     carry a nonce, so its policy (next.config.ts) allows inline
     scripts instead (speed over this extra layer).
   The site loads nothing from other origins.
   ============================================================ */

import { THEME_SCRIPT_HASH } from "./theme";

export const NONCE_HEADER = "x-nonce";

function sitePolicy(scriptSources: string, isDevelopment: boolean, upgradeRequests: boolean): string {
  return [
    "default-src 'self'",
    `script-src 'self' ${scriptSources}${isDevelopment ? " 'unsafe-eval'" : ""}`,
    // Motion and the layout set inline style attributes
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self'",
    "media-src 'self'",
    `connect-src 'self'${isDevelopment ? " ws: wss:" : ""}`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    ...(upgradeRequests ? ["upgrade-insecure-requests"] : []),
  ].join("; ");
}

/** `upgradeRequests`: add upgrade-insecure-requests (production; see lib/https-only.ts). */
export function siteContentSecurityPolicy(nonce: string, isDevelopment: boolean, upgradeRequests = !isDevelopment): string {
  return sitePolicy(`'nonce-${nonce}' '${THEME_SCRIPT_HASH}' 'strict-dynamic'`, isDevelopment, upgradeRequests);
}

/** The prerendered home page's policy: scripts from this origin only, inline ones included. */
export function prerenderedContentSecurityPolicy(isDevelopment: boolean, upgradeRequests = !isDevelopment): string {
  return sitePolicy("'unsafe-inline'", isDevelopment, upgradeRequests);
}
