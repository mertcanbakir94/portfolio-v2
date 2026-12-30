/* ============================================================
   Command menu logic: matching, grouping, recent items and
   keyboard movement. No React here, so it is unit-tested.
   ============================================================ */

export type SearchGroup = "recent" | "pages" | "projects" | "roles" | "homeSections";

export interface SearchEntry {
  group: Exclude<SearchGroup, "recent">;
  label: string;
  /** Extra words to match on (slug, company, the other language's title). */
  keywords?: string;
  /** Panel-relative path. */
  href: string;
}

export interface CommandItem {
  /** Stable DOM-safe id for aria-activedescendant. */
  id: string;
  group: SearchGroup;
  entry: SearchEntry;
}

export interface CommandSection {
  group: SearchGroup;
  items: CommandItem[];
}

export const MAX_RESULTS = 12;
export const MAX_RECENT = 5;
export const RECENT_KEY = "panel:recent";

const GROUP_ORDER: SearchGroup[] = ["recent", "pages", "projects", "homeSections", "roles"];

/** Lower case, no accents, Turkish dotless i folded: "Şipşak" and "sipsak" match. */
export function normalise(value: string): string {
  return value.toLocaleLowerCase("tr").normalize("NFKD").replace(/\p{M}/gu, "").replace(/ı/g, "i");
}

function sameEntry(a: SearchEntry, b: SearchEntry): boolean {
  return a.href === b.href && a.label === b.label;
}

/**
 * The sections to show. With no query: recent items, then every page.
 * With a query: matches in every group, capped at MAX_RESULTS in total.
 * Recent items that no longer exist in the index are dropped.
 */
export function buildSections(index: readonly SearchEntry[], recent: readonly SearchEntry[], query: string): CommandSection[] {
  const needle = normalise(query.trim());
  const liveRecent = recent.filter((item) => index.some((entry) => sameEntry(entry, item)));

  const picked: { group: SearchGroup; entry: SearchEntry }[] = needle
    ? index
        .filter((entry) => normalise(`${entry.label} ${entry.keywords ?? ""}`).includes(needle))
        .slice(0, MAX_RESULTS)
        .map((entry) => ({ group: entry.group, entry }))
    : [
        ...liveRecent.map((entry) => ({ group: "recent" as const, entry })),
        ...index.filter((entry) => entry.group === "pages").map((entry) => ({ group: entry.group, entry })),
      ];

  return GROUP_ORDER.map((group) => ({
    group,
    items: picked
      .filter((item) => item.group === group)
      .map((item, position) => ({ id: `cmd-${group}-${position}`, group, entry: item.entry })),
  })).filter((section) => section.items.length > 0);
}

/** The flat order the arrow keys walk through. */
export function flatten(sections: readonly CommandSection[]): CommandItem[] {
  return sections.flatMap((section) => section.items);
}

export type MoveKey = "ArrowDown" | "ArrowUp" | "Home" | "End";

/** Next active position; arrows wrap around, an empty list has none (-1). */
export function move(current: number, length: number, key: MoveKey): number {
  if (length === 0) return -1;
  switch (key) {
    case "ArrowDown":
      return current < 0 ? 0 : (current + 1) % length;
    case "ArrowUp":
      return current < 0 ? length - 1 : (current - 1 + length) % length;
    case "Home":
      return 0;
    case "End":
      return length - 1;
  }
}

/** Puts an entry first in the recent list without duplicates; returns a new list. */
export function pushRecent(recent: readonly SearchEntry[], entry: SearchEntry): SearchEntry[] {
  const { group, label, href } = entry;
  return [{ group, label, href }, ...recent.filter((item) => !sameEntry(item, entry))].slice(0, MAX_RECENT);
}

const GROUPS = new Set<string>(["pages", "projects", "roles", "homeSections"]);

/** Reads the stored recent list; anything malformed is ignored rather than trusted. */
export function parseRecent(raw: string | null): SearchEntry[] {
  if (!raw) return [];
  try {
    const value: unknown = JSON.parse(raw);
    if (!Array.isArray(value)) return [];
    return value
      .filter(
        (item): item is SearchEntry =>
          typeof item === "object" &&
          item !== null &&
          GROUPS.has((item as SearchEntry).group) &&
          typeof (item as SearchEntry).label === "string" &&
          typeof (item as SearchEntry).href === "string" &&
          /^\/(?!\/)/.test((item as SearchEntry).href), // panel-relative only; "//host" would leave the panel
      )
      .slice(0, MAX_RECENT);
  } catch {
    return []; // a hand-edited or old value: start a fresh list
  }
}
