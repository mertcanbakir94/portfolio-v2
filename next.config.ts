import type { NextConfig } from "next";
import path from "node:path";
import { httpsOnly } from "./lib/https-only";
import { LOCALE_COOKIE } from "./lib/i18n/config";
import { prerenderedContentSecurityPolicy } from "./lib/site-csp";
import { DEVICE_SIZES, IMAGE_QUALITY, IMAGE_SIZES } from "./lib/image-sizes";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
];

/** The panel's host serves the panel at "/" (proxy.ts): the site's own rules leave it alone. */
const NOT_PANEL_HOST = [{ type: "host" as const, value: "panel\\..*" }];

const homeRedirect = (locale: "en" | "tr", has?: { type: "cookie" | "header"; key: string; value: string }[]) => ({
  source: "/",
  destination: `/${locale}`,
  permanent: false,
  missing: NOT_PANEL_HOST,
  ...(has ? { has } : {}),
});

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Vercel BotID (instrumentation-client.ts) only where its challenge script is served: on Vercel.
  // Elsewhere (development, the browser tests) the client would fail to load it and break the protected forms.
  env: { BOTID_ENABLED: process.env.VERCEL ? "1" : "" },
  poweredByHeader: false,
  // Dev only: keep the Next.js badge off the panel's account card in the bottom-left corner.
  devIndicators: { position: "bottom-right" },
  // A second dev server (e.g. the panel on another port) can keep its own build folder: NEXT_DIST_DIR=.next-panel
  distDir: process.env.NEXT_DIST_DIR || ".next",
  // Pin the tracing root to this project (multiple lockfiles exist on the machine)
  outputFileTracingRoot: path.join(import.meta.dirname),
  // Files the share images read from disk at request time
  outputFileTracingIncludes: {
    "/[locale]/opengraph-image": ["./lib/og-assets/**", "./node_modules/geist/dist/fonts/**/*.ttf"],
    "/[locale]/work/[slug]/opengraph-image": ["./node_modules/geist/dist/fonts/geist-sans/*.ttf"],
    // Site images live outside public/ so they can be gated (app/work/[slug]/[file]/route.ts)
    "/work/[slug]/[file]": ["./assets/work/**"],
    "/photos/[file]": ["./assets/photos/**"],
  },
  experimental: {
    optimizePackageImports: ["motion"],
    // Panel uploads: images up to 10 MB travel through a server action (default limit: 1 MB)…
    serverActions: { bodySizeLimit: "11mb" },
    // …and through proxy.ts, which buffers request bodies (default limit: 10 MB, without room for the form overhead)
    proxyClientMaxBodySize: "11mb",
  },
  images: {
    // Site images are resized by their own routes (/work/<slug>/<file>, /panel/media/file/…) through
    // this loader, not by Vercel's image optimizer: the free plan allows 5,000 optimizer
    // transformations a month, and the site ran out of them. See lib/image-sizes.ts.
    loader: "custom",
    loaderFile: "./lib/image-loader.ts",
    deviceSizes: [...DEVICE_SIZES],
    imageSizes: [...IMAGE_SIZES],
    qualities: [IMAGE_QUALITY],
  },
  // Other locale and legacy URL redirects live in proxy.ts
  async redirects() {
    // case studies that were removed from the portfolio → the work list
    return [
      // "/" → the visitor's language: the saved choice, then the browser's. Here rather than in proxy.ts,
      // so the first visitor after a quiet spell does not wait for the proxy to start.
      homeRedirect("tr", [{ type: "cookie", key: LOCALE_COOKIE, value: "tr" }]),
      homeRedirect("en", [{ type: "cookie", key: LOCALE_COOKIE, value: "en" }]),
      homeRedirect("tr", [{ type: "header", key: "accept-language", value: "^(?:.*,)?\\s*[tT][rR](?:[^a-zA-Z0-9_].*)?$" }]),
      homeRedirect("en"),
      { source: "/:locale(en|tr)/work/instafollowers", destination: "/:locale#work", permanent: true },
    ];
  },
  async headers() {
    const panelHost = process.env.PANEL_HOST?.trim().toLowerCase();
    return [
      { source: "/:path*", headers: securityHeaders },
      // `next start` sends prerendered pages with stale-while-revalidate, which Firefox applies in its own cache:
      // right after a publish it showed the old page. Vercel already answers with this value.
      ...(process.env.VERCEL
        ? []
        : [{ source: "/:locale(en|tr)", missing: NOT_PANEL_HOST, headers: [{ key: "Cache-Control", value: "public, max-age=0, must-revalidate" }] }]),
      // The prerendered home page; every other page gets its policy, with a nonce, from proxy.ts.
      {
        source: "/:locale(en|tr)",
        missing: NOT_PANEL_HOST,
        headers: [{ key: "Content-Security-Policy", value: prerenderedContentSecurityPolicy(process.env.NODE_ENV !== "production", httpsOnly()) }],
      },
      // The panel host is never meant for search engines, whatever it serves (pages, files, robots.txt).
      ...(panelHost ? [{ source: "/:path*", has: [{ type: "host" as const, value: panelHost }], headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] }] : []),
    ];
  },
};

export default nextConfig;
