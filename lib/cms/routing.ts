/* ============================================================
   Where the content panel lives. Shared by proxy.ts and the
   panel's server code, so it must stay free of Node-only imports.
   ============================================================ */

type Env = Record<string, string | undefined>;

/** Path of the panel inside the app (app/panel). */
export const PANEL_PATH = "/panel";

/** Uploads served by the app itself (local file store): reachable under /panel on every host. */
export const PANEL_FILE_PATH = `${PANEL_PATH}/media/file/`;

/** Request header set by proxy.ts: the prefix panel links need on this host ("" or "/panel"). */
export const PANEL_BASE_HEADER = "x-panel-base";

/** Any "panel." host, when no exact host is configured. */
const PANEL_HOST_PATTERN = /^panel\./i;
/** panel.localhost (any port), for development and the browser tests. */
const LOCAL_PANEL_HOST_PATTERN = /^panel\.localhost(:\d+)?$/i;

/**
 * Whether the request came in on the panel's own host. With PANEL_HOST set (production:
 * "panel.mertcanbakir.com") only that exact name counts, plus panel.localhost outside
 * production; without it, any host that starts with "panel.".
 */
export function isPanelHost(host: string | null | undefined, env: Env = process.env): boolean {
  if (host == null) return false;
  const exact = env.PANEL_HOST?.trim().toLowerCase();
  if (!exact) return PANEL_HOST_PATTERN.test(host);
  const name = host.toLowerCase();
  if (name === exact || name.split(":")[0] === exact) return true;
  return env.NODE_ENV !== "production" && LOCAL_PANEL_HOST_PATTERN.test(name);
}

export function isPanelPath(pathname: string): boolean {
  return pathname === PANEL_PATH || pathname.startsWith(`${PANEL_PATH}/`);
}

/**
 * Whether /panel may be opened on a host that is not the panel host.
 * Always in development; in production only when PANEL_ALLOW_PATH=1 (preview deployments).
 */
export function panelPathAllowed(env: Env = process.env): boolean {
  return env.NODE_ENV !== "production" || env.PANEL_ALLOW_PATH === "1";
}

/** Join the panel base with a panel-relative path: ("", "/projects") → "/projects"; ("/panel", "/") → "/panel". */
export function joinPanelPath(base: string, path: string): string {
  const clean = path.startsWith("/") ? path : `/${path}`;
  if (clean === "/") return base || "/";
  return `${base}${clean}`;
}

/**
 * Content-Security-Policy for panel pages. Scripts need the per-request nonce; inline styles are
 * allowed because drag and drop and progress bars set style attributes. Images may come from
 * the app, data/blob URLs (previews) and https (the storage bucket).
 */
export function panelContentSecurityPolicy(nonce: string, isDevelopment: boolean): string {
  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${isDevelopment ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    // Panel images are all served from this origin (uploads and site files)
    "img-src 'self' data: blob:",
    "font-src 'self'",
    // the video compressor (components/panel/media/clip/); 'strict-dynamic' would keep its worker out
    "worker-src 'self'",
    `connect-src 'self'${isDevelopment ? " ws: wss:" : ""}`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join("; ");
}
