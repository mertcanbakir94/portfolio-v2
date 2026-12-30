import type { MetadataRoute } from "next";
import { headers } from "next/headers";
import { isPanelHost } from "@/lib/cms/routing";
import { robotsFile } from "@/lib/site";
import { getSiteContent } from "@/lib/site-content/server";

/**
 * Everything is disallowed while the panel keeps the site out of search engines (settings → indexable),
 * and always on the panel's own host, which is never meant to be crawled.
 */
export default async function robots(): Promise<MetadataRoute.Robots> {
  if (isPanelHost((await headers()).get("host"))) return { rules: { userAgent: "*", disallow: "/" } };
  const { site } = await getSiteContent();
  return robotsFile(site);
}
