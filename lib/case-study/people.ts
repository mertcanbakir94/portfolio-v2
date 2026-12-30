/* ============================================================
   Profile links of the people on a project (the tags in the
   bands hero). A link is content the panel can store, so it is
   checked here before it becomes an href.
   ============================================================ */
import type { Person } from "@/lib/work-types";

/** Sites a profile link is named after; a link to any other site is announced with the generic word. */
const PROFILE_SITES: readonly { host: string; name: string }[] = [
  { host: "linkedin.com", name: "LinkedIn" },
  { host: "github.com", name: "GitHub" },
  { host: "dribbble.com", name: "Dribbble" },
  { host: "behance.net", name: "Behance" },
];

/** Words the label of a linked tag is built from (from the dictionary). */
export interface PersonLinkWords {
  /** generic name of a link to a site without a known name, e.g. "profile" */
  profile: string;
  /** e.g. "(opens in a new tab)" */
  newTab: string;
}

function parseWebUrl(href: string | undefined): URL | undefined {
  const value = href?.trim();
  if (!value) return undefined;
  try {
    const url = new URL(value);
    const isWeb = url.protocol === "https:" || url.protocol === "http:";
    // an address with a user name or password in it is never a profile link
    return isWeb && !url.username && !url.password ? url : undefined;
  } catch {
    // not an absolute URL (a typo, a bare domain): the tag is shown without a link
    return undefined;
  }
}

/** A person's link as a safe href: an absolute http(s) address, or none (the tag is then plain text). */
export function profileHref(person: Person): string | undefined {
  return parseWebUrl(person.href)?.href;
}

/** "LinkedIn" for an address on linkedin.com or one of its subdomains; undefined for a site without a known name. */
export function profileSite(href: string): string | undefined {
  const host = parseWebUrl(href)?.hostname.toLowerCase();
  if (!host) return undefined;
  return PROFILE_SITES.find((site) => host === site.host || host.endsWith(`.${site.host}`))?.name;
}

/** What a screen reader hears for a linked tag: "Ada Lovelace, LinkedIn (opens in a new tab)". */
export function personLinkLabel(name: string, href: string, words: PersonLinkWords): string {
  return `${name}, ${profileSite(href) ?? words.profile} ${words.newTab}`;
}
