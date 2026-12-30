/* ============================================================
   Whether the app insists on https: Secure cookies and, on the
   public site, the CSP's upgrade-insecure-requests. On in
   production. The browser tests run the production build on
   plain http://localhost, where Safari keeps no Secure cookie
   and does upgrade localhost requests to https, so
   playwright.config.ts sets E2E_PLAIN_HTTP=1 for its server.
   The flag is ignored on Vercel. Edge-safe: no Node imports.
   ============================================================ */

type Env = Record<string, string | undefined>;

export function httpsOnly(env: Env = process.env): boolean {
  if (env.NODE_ENV !== "production") return false;
  return env.E2E_PLAIN_HTTP !== "1" || Boolean(env.VERCEL);
}
