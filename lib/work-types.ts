/* ============================================================
   Selected work: types, labels and list helpers. No content.
   Client components import from here, never from lib/work.ts:
   that file holds the case studies themselves (PROJECTS), and a
   value imported from it would ship them in the client bundle.
   lib/work.ts re-exports everything below.
   ============================================================ */
import type { L } from "@/lib/i18n/config";
import type { Glance, Media, ProjectTheme, Section } from "@/lib/case-study/types";

/**
 * The one list of industries: the work filter keeps this order, and the panel's schema takes its ids from here.
 * The first eight are the ones the site's projects used first; new ids go at the end, so stored values never change.
 * The panel's sector picker sorts them by name in the panel's language.
 */
export const INDUSTRIES = [
  "healthcare",
  "saas",
  "logistics",
  "ecommerce",
  "education",
  "beauty",
  "industrial",
  "photo",
  "fintech",
  "banking",
  "insurance",
  "crypto",
  "retail",
  "fashion",
  "food",
  "restaurant",
  "travel",
  "hospitality",
  "real-estate",
  "construction",
  "automotive",
  "mobility",
  "energy",
  "manufacturing",
  "agriculture",
  "telecom",
  "media",
  "entertainment",
  "gaming",
  "music",
  "sports",
  "social",
  "marketing",
  "hr",
  "legal",
  "government",
  "nonprofit",
  "cybersecurity",
  "ai",
  "developer-tools",
  "productivity",
  "iot",
  "pharma",
  "pets",
  "events",
  "other",
] as const;
export type Industry = (typeof INDUSTRIES)[number];

export const INDUSTRY_LABEL: Record<Industry, L> = {
  healthcare: { en: "Healthcare", tr: "Sağlık" },
  saas: { en: "B2B SaaS", tr: "B2B SaaS" },
  logistics: { en: "Logistics", tr: "Lojistik" },
  ecommerce: { en: "E-commerce", tr: "E-ticaret" },
  education: { en: "Education", tr: "Eğitim" },
  beauty: { en: "Beauty & wellness", tr: "Güzellik ve bakım" },
  industrial: { en: "Industrial B2B", tr: "Endüstriyel B2B" },
  photo: { en: "Photo management", tr: "Fotoğraf yönetimi" },
  fintech: { en: "Fintech", tr: "Finansal teknoloji" },
  banking: { en: "Banking & finance", tr: "Bankacılık ve finans" },
  insurance: { en: "Insurance", tr: "Sigorta" },
  crypto: { en: "Crypto & blockchain", tr: "Kripto ve blokzincir" },
  retail: { en: "Retail", tr: "Perakende" },
  fashion: { en: "Fashion", tr: "Moda" },
  food: { en: "Food & beverage", tr: "Yiyecek ve içecek" },
  restaurant: { en: "Restaurants & delivery", tr: "Restoran ve yemek siparişi" },
  travel: { en: "Travel", tr: "Seyahat" },
  hospitality: { en: "Hospitality", tr: "Otelcilik ve konaklama" },
  "real-estate": { en: "Real estate", tr: "Gayrimenkul" },
  construction: { en: "Construction", tr: "İnşaat" },
  automotive: { en: "Automotive", tr: "Otomotiv" },
  mobility: { en: "Mobility & transport", tr: "Ulaşım ve mobilite" },
  energy: { en: "Energy & utilities", tr: "Enerji" },
  manufacturing: { en: "Manufacturing", tr: "Üretim" },
  agriculture: { en: "Agriculture", tr: "Tarım" },
  telecom: { en: "Telecommunications", tr: "Telekomünikasyon" },
  media: { en: "Media & publishing", tr: "Medya ve yayıncılık" },
  entertainment: { en: "Entertainment & streaming", tr: "Eğlence ve dijital yayın" },
  gaming: { en: "Gaming", tr: "Oyun" },
  music: { en: "Music & audio", tr: "Müzik ve ses" },
  sports: { en: "Sports & fitness", tr: "Spor ve fitness" },
  social: { en: "Social & community", tr: "Sosyal medya ve topluluk" },
  marketing: { en: "Marketing & advertising", tr: "Pazarlama ve reklam" },
  hr: { en: "HR & recruiting", tr: "İnsan kaynakları" },
  legal: { en: "Legal", tr: "Hukuk" },
  government: { en: "Government & public sector", tr: "Kamu" },
  nonprofit: { en: "Non-profit", tr: "Sivil toplum" },
  cybersecurity: { en: "Cybersecurity", tr: "Siber güvenlik" },
  ai: { en: "AI", tr: "Yapay zekâ" },
  "developer-tools": { en: "Developer tools", tr: "Geliştirici araçları" },
  productivity: { en: "Productivity & collaboration", tr: "Verimlilik ve iş birliği" },
  iot: { en: "IoT & smart home", tr: "Nesnelerin interneti ve akıllı ev" },
  pharma: { en: "Pharma & biotech", tr: "İlaç ve biyoteknoloji" },
  pets: { en: "Pets", tr: "Evcil hayvan" },
  events: { en: "Events & ticketing", tr: "Etkinlik ve biletleme" },
  other: { en: "Other", tr: "Diğer" },
};

/** Someone who worked on the project; `href` (a profile link) is optional and may be added later. */
export interface Person {
  name: string;
  href?: string;
}

/** A headline number shown under the hero in the "bands" layout. */
export interface Stat {
  value: string;
  label: L;
}

export type Motif = "booking" | "growth" | "orbit" | "ticket" | "route" | "timeline" | "roadmap";

/** A device render with a transparent background, drawn on a typographic cover in place of its motif. */
export interface CoverArt {
  src: string;
  /** CSS aspect ratio of the file, e.g. "1400 / 2063" */
  ratio: string;
}

export interface Cover {
  field: string;
  ink: string;
  motif: Motif;
  /** a short descriptor under the title, e.g. "Online Education App"; with it the title is set larger, as a lockup */
  subtitle?: L;
  art?: CoverArt;
  src?: string;
  /** wide 21:9 image for the featured card (set in the panel); `src` is the standard 4:3 one */
  wideSrc?: string;
  /** the image itself carries the project's name (both `src` and `wideSrc`), so a card under it does not repeat it */
  titled?: boolean;
  alt?: L;
}

export interface Project {
  slug: string;
  title: L;
  company: string;
  /** Left out when the dates add nothing for the reader. */
  period?: L;
  industry: Industry;
  platforms: L<string[]>;
  role: L;
  team?: L;
  /** the people behind the project, shown as tags under the team line in the bands hero */
  people?: Person[];
  /** one sentence: what the product is and what I did */
  summary: L;
  /** <title> (brand is appended by the layout) and meta description */
  seo: { title: L; description: L };
  glance: Glance;
  sections: Section[];
  tags: L<string[]>;
  cover: Cover;
  /** the live product (store page or website): a button in the hero and in the closing band */
  live?: ProjectLink;
  /** e.g. a note that screens are recreated or blurred under NDA */
  note?: L;
  /**
   * "chapters" (default) groups sections into numbered chapters in a fixed order.
   * "bands" shows them in the order written, each as a full-width panel
   * (see components/case-study/bands.tsx).
   */
  layout?: "chapters" | "bands";
  /* ---- "bands" layout only ---- */
  theme?: ProjectTheme;
  stats?: Stat[];
  /** what the work covered, e.g. "Mobile UI and design system" */
  scope?: L;
  tools?: string[];
  /** the cover render shown beside the title: a device mockup exported with a transparent background */
  heroArt?: Media;
  /**
   * One sentence that opens the overview, with an image beside it. When set,
   * it replaces the challenge / approach / outcome cards built from `glance`.
   */
  overview?: ProjectOverview;
}

export interface ProjectLink {
  /** an https address */
  href: string;
  label: L;
}

export interface ProjectOverview {
  statement: L;
  /** second half of the statement, set in a muted tone */
  statementMuted?: L;
  media?: Media;
}

/** The image files a cover shows: `standard` at every width, replaced by `wide` from the md breakpoint up when set. */
export interface CoverImages {
  standard?: string;
  wide?: string;
}

/**
 * Which image a cover uses. The featured card (`wide`) is 21:9 from the md breakpoint up and 4:3 below it:
 * it takes `wideSrc` for the wide shape when one is set. Every other cover uses `src`.
 * An empty result means the cover is drawn in code.
 */
export function coverImages(cover: Cover, wide: boolean): CoverImages {
  if (!wide || !cover.wideSrc) return cover.src ? { standard: cover.src } : {};
  if (!cover.src || cover.src === cover.wideSrc) return { standard: cover.wideSrc };
  return { standard: cover.src, wide: cover.wideSrc };
}

/**
 * True when the cover itself shows the project's name: a cover drawn in code always sets it, an image
 * cover only when it is marked `titled`. A card under such a cover does not print the name a second time.
 */
export function coverShowsTitle(cover: Cover, wide: boolean): boolean {
  return cover.titled === true || !coverImages(cover, wide).standard;
}

/* ---------- list helpers: work on projects and on project cards alike ---------- */

interface HasSlug {
  slug: string;
}
interface HasIndustry {
  industry: Industry;
}

/** Industries that have at least one entry, in the fixed order of INDUSTRIES: the work filter shows only these. */
export function activeIndustries(items: readonly HasIndustry[]): Industry[] {
  return INDUSTRIES.filter((industry) => items.some((item) => item.industry === industry));
}

/** A valid filter value: one of the industries the list currently has. */
export function isActiveIndustry(value: string | null | undefined, industries: readonly Industry[]): value is Industry {
  return value != null && (industries as readonly string[]).includes(value);
}

export function findBySlug<T extends HasSlug>(items: readonly T[], slug: string | null | undefined): T | undefined {
  return slug ? items.find((item) => item.slug === slug) : undefined;
}

/** Position in the list, from 0; -1 when the slug is not in it. */
export function positionOf(items: readonly HasSlug[], slug: string): number {
  return items.findIndex((item) => item.slug === slug);
}

/** The entry before or after this one, wrapping around. None for an unknown slug or while the list holds a single entry. */
export function siblingOf<T extends HasSlug>(items: readonly T[], slug: string, step: 1 | -1): T | undefined {
  if (items.length < 2) return undefined;
  const index = positionOf(items, slug);
  if (index < 0) return undefined;
  return items[(index + step + items.length) % items.length];
}

/** The entry before or after this one, without wrapping: none before the first or after the last, or for an unknown slug. */
export function neighbourOf<T extends HasSlug>(items: readonly T[], slug: string, step: 1 | -1): T | undefined {
  const index = positionOf(items, slug);
  if (index < 0) return undefined;
  return items[index + step];
}
