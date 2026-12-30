"use client";

import { createContext, useContext, useMemo, type ReactNode } from "react";
import type { Locale } from "@/lib/i18n/config";
import { getDict, type Dict } from "@/lib/i18n/dictionary";
import { applyCopy, type PublicSiteContent } from "@/lib/site-content/types";

/* The site's content for client components: identity, home-page copy, counters, approach steps
   and the project cards. Set once in app/[locale]/layout.tsx from the published release.
   It never holds case-study content: that is loaded on demand (and only when unlocked). */

const SiteContentContext = createContext<PublicSiteContent | null>(null);

export function SiteContentProvider({ value, children }: { value: PublicSiteContent; children: ReactNode }) {
  return <SiteContentContext.Provider value={value}>{children}</SiteContentContext.Provider>;
}

export function useSiteContent(): PublicSiteContent {
  const value = useContext(SiteContentContext);
  if (!value) throw new Error("useSiteContent must be used inside SiteContentProvider");
  return value;
}

/** Interface strings for a locale, with the home-page copy edited in the panel laid over them. */
export function useSiteDict(locale: Locale): Dict {
  const { copy } = useSiteContent();
  return useMemo(() => applyCopy(getDict(locale), copy, locale), [copy, locale]);
}
