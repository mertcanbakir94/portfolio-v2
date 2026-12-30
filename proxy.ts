import { NextResponse, type NextRequest } from "next/server";
import { DEFAULT_LOCALE, LOCALE_COOKIE, isLocale, type Locale } from "@/lib/i18n/config";
import {
  PANEL_BASE_HEADER,
  PANEL_FILE_PATH,
  PANEL_PATH,
  isPanelHost,
  isPanelPath,
  panelContentSecurityPolicy,
  panelPathAllowed,
} from "@/lib/cms/routing";
import { isPhotoTakenOut } from "@/lib/image-sizes";
import { NONCE_HEADER, siteContentSecurityPolicy } from "@/lib/site-csp";
import { httpsOnly } from "@/lib/https-only";

const CSP_HEADER = "Content-Security-Policy";

/** Cookie first (explicit choice), then the browser's language. */
function detectLocale(req: NextRequest): Locale {
  const saved = req.cookies.get(LOCALE_COOKIE)?.value;
  if (isLocale(saved)) return saved;
  const accept = req.headers.get("accept-language") ?? "";
  return /(^|,)\s*tr\b/i.test(accept) ? "tr" : DEFAULT_LOCALE;
}

/**
 * Pass the request on to a panel page: tells the panel which URL prefix its links carry on this
 * host ("" on the panel host) and sets the page's Content-Security-Policy with a fresh nonce.
 * Next reads the policy from the request headers and puts the nonce on its own scripts.
 */
function toPanel(req: NextRequest, base: string, rewriteTo?: string): NextResponse {
  const nonce = btoa(crypto.randomUUID());
  const policy = panelContentSecurityPolicy(nonce, process.env.NODE_ENV !== "production");
  const headers = new Headers(req.headers);
  headers.set(PANEL_BASE_HEADER, base);
  headers.set("x-nonce", nonce);
  headers.set(CSP_HEADER, policy);

  let response: NextResponse;
  if (rewriteTo) {
    const url = req.nextUrl.clone();
    url.pathname = rewriteTo;
    response = NextResponse.rewrite(url, { request: { headers } });
  } else {
    response = NextResponse.next({ request: { headers } });
  }
  response.headers.set(CSP_HEADER, policy);
  // Belt and braces next to the page's own noindex: covers redirects and error pages too.
  response.headers.set("X-Robots-Tag", "noindex, nofollow");
  return response;
}

/** Pass a site page on with its Content-Security-Policy and a fresh nonce (Next reads both from the request). */
function toSite(req: NextRequest): NextResponse {
  const nonce = btoa(crypto.randomUUID());
  const policy = siteContentSecurityPolicy(nonce, process.env.NODE_ENV !== "production", httpsOnly());
  const headers = new Headers(req.headers);
  headers.set(NONCE_HEADER, nonce);
  headers.set(CSP_HEADER, policy);
  const response = NextResponse.next({ request: { headers } });
  response.headers.set(CSP_HEADER, policy);
  return response;
}

/** The site's 404 page, with the same Content-Security-Policy as every other site page. */
function notFound(req: NextRequest): NextResponse {
  const url = req.nextUrl.clone();
  url.pathname = `/${detectLocale(req)}/not-found`;
  const nonce = btoa(crypto.randomUUID());
  const policy = siteContentSecurityPolicy(nonce, process.env.NODE_ENV !== "production", httpsOnly());
  const headers = new Headers(req.headers);
  headers.set(NONCE_HEADER, nonce);
  headers.set(CSP_HEADER, policy);
  const response = NextResponse.rewrite(url, { status: 404, request: { headers } });
  response.headers.set(CSP_HEADER, policy);
  return response;
}

/**
 * The content panel lives at app/panel. On its own host (panel.mertcanbakir.com, panel.localhost)
 * it is served from the root: /projects → app/panel/projects. On any other host the /panel path
 * works in development only, so the public site never exposes it.
 */
function panelProxy(req: NextRequest): NextResponse | null {
  const { pathname } = req.nextUrl;
  const onPanelHost = isPanelHost(req.headers.get("host"));
  const isFile = pathname.startsWith(PANEL_FILE_PATH);

  if (onPanelHost) {
    // Uploaded files keep their /panel/media/file/… address on every host (the route sets its own headers).
    if (isFile) return NextResponse.next();
    if (isPanelPath(pathname)) {
      // /panel/projects on the panel host → /projects (one canonical URL)
      const url = req.nextUrl.clone();
      url.pathname = pathname.slice(PANEL_PATH.length) || "/";
      return NextResponse.redirect(url, 308);
    }
    return toPanel(req, "", `${PANEL_PATH}${pathname === "/" ? "" : pathname}`);
  }

  if (!isPanelPath(pathname)) return null;
  // Uploaded images are site content too: served on every host (the route sets its own headers).
  if (isFile) return NextResponse.next();
  if (!panelPathAllowed()) return notFound(req);
  return toPanel(req, PANEL_PATH);
}

/** A photograph is there to be seen on its page: its address opened by itself leads home. */
function photoTakenOut(req: NextRequest): NextResponse | null {
  const { pathname } = req.nextUrl;
  if (!pathname.startsWith(PANEL_FILE_PATH) || !isPhotoTakenOut(pathname.slice(PANEL_FILE_PATH.length), req.headers.get("sec-fetch-dest"))) return null;
  const url = req.nextUrl.clone();
  url.pathname = "/";
  url.search = "";
  return NextResponse.redirect(url, { status: 307, headers: { "Cache-Control": "no-store" } });
}

export function proxy(req: NextRequest): NextResponse {
  const photo = photoTakenOut(req);
  if (photo) return photo;
  const panel = panelProxy(req);
  if (panel) return panel;

  const { pathname } = req.nextUrl;
  // Reached only through the /panel matcher below; site files with an extension are never rewritten.
  if (pathname.includes(".")) return NextResponse.next();
  if (isLocale(pathname.split("/")[1])) return toSite(req);
  // Forms post to a page under a locale. Any other POST is not a visit to redirect: Vercel Web Analytics
  // reports page views to a path of its own on this host.
  if (req.method === "POST") return NextResponse.next();

  const locale = detectLocale(req);
  const url = req.nextUrl.clone();

  // Unprefixed case-study URLs: /work/<slug> → /<locale>/work/<slug> (indexable page; the home page opens it as a sheet)
  const legacyCase = pathname.match(/^\/work\/([a-z0-9-]+)\/?$/);
  if (legacyCase) {
    url.pathname = `/${locale}/work/${legacyCase[1]}`;
    url.search = "";
    return NextResponse.redirect(url, 308);
  }
  // Old template URLs
  if (pathname.startsWith("/projects")) {
    url.pathname = `/${locale}`;
    url.search = "";
    url.hash = "work";
    return NextResponse.redirect(url, 308);
  }

  url.pathname = `/${locale}${pathname === "/" ? "" : pathname}`;
  return NextResponse.redirect(url);
}

export const config = {
  matcher: [
    // Skip Next and Vercel internals and any path with a file extension (images, sitemap.xml, robots.txt…).
    // Also skip "/", /en and /tr: the home page comes prerendered from the CDN, and starting the proxy first
    // would keep the first visitor waiting. next.config.ts has their redirect and Content-Security-Policy.
    "/((?!$|(?:en|tr)/?$|_next|_vercel|api|.*\\..*).*)",
    // On the panel's own host those addresses are the panel's.
    { source: "/", has: [{ type: "host", value: "panel\\..*" }] },
    { source: "/(en|tr)", has: [{ type: "host", value: "panel\\..*" }] },
    // …but every /panel path goes through the proxy, dots included, so the panel gate cannot be sidestepped.
    "/panel/:path*",
  ],
};
