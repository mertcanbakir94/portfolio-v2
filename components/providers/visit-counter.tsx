import { Analytics } from "@vercel/analytics/next";

/**
 * Counts page views with Vercel Web Analytics (no cookies, no personal data); the panel's overview
 * shows them. Only on the live site: previews would spend the free plan's monthly allowance, and
 * elsewhere the script is not served.
 */
export function VisitCounter() {
  return process.env.VERCEL_ENV === "production" ? <Analytics /> : null;
}
