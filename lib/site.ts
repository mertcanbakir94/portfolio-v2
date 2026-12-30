/* ============================================================
   Site-wide identity, contact and navigation.
   ============================================================ */
import type { Metadata, MetadataRoute } from "next";
import type { L, Locale } from "@/lib/i18n/config";

export const SITE = {
  name: "Mert Can Bakır",
  // the host the site is served from: the bare domain redirects here, so canonical, sitemap and share links match it
  url: "https://www.mertcanbakir.com",
  timeZone: "Europe/Istanbul",
  email: "mertcanbakir94@gmail.com",
  linkedin: "https://www.linkedin.com/in/mertcanbakir",
  dribbble: "https://dribbble.com/mertcanbakir",
  role: { en: "Senior UX/UI Designer", tr: "Kıdemli UX/UI Tasarımcısı" } as L,
  location: { en: "Istanbul, Turkey", tr: "İstanbul, Türkiye" } as L,
  /** The status line above the hero title, beside the green dot. It never repeats the role, which is
      written once under the name (one title across the site, the <title> and the share images). */
  current: {
    title: { en: "Open to new roles", tr: "Yeni iş tekliflerine açık" } as L,
  },
  /** <title> on the home page (also the default for pages without their own). */
  seoTitle: {
    en: "Mert Can Bakır — Senior UX/UI Designer, Istanbul",
    tr: "Mert Can Bakır — Kıdemli UX/UI Tasarımcısı, İstanbul",
  } as L,
  description: {
    en: "Senior UX/UI designer in Istanbul with 7+ years and 10+ products shipped across healthcare, B2B SaaS, logistics and e-commerce.",
    tr: "İstanbul'da 7+ yıl deneyimli kıdemli UX/UI tasarımcısı; sağlık, B2B SaaS, lojistik ve e-ticarette 10+ ürün teslim etti.",
  } as L,
  /** Topics for structured data (Person.knowsAbout) — all from the CV. */
  knowsAbout: [
    "UX design",
    "UI design",
    "Product design",
    "User research",
    "Usability testing",
    "A/B testing",
    "Information architecture",
    "Interaction design",
    "Prototyping",
    "Design systems",
    "Accessibility",
    "Figma",
    "Industrial design",
  ],
} as const;

export function workHref(locale: Locale, slug: string): string {
  return `/${locale}/work/${slug}`;
}

export type SectionId = "work" | "approach" | "experience" | "contact";
// in page order, so the menu reads top to bottom
export const NAV: SectionId[] = ["work", "experience", "approach", "contact"];

export function sectionHref(locale: Locale, id: string): string {
  return `/${locale}#${id}`;
}

export type SocialKey = "linkedin" | "dribbble" | "email";
export interface Social {
  key: SocialKey;
  label: L;
  href: string;
  external: boolean;
}

/** The part of the site identity the contact channels are built from (the published settings, or SITE). */
export interface ContactChannels {
  linkedin: string;
  dribbble: string;
  email: string;
}

/**
 * Only channels that really exist: one the panel left empty is left out.
 * Add more here (key + icon in components/ui/social-icon.tsx).
 */
export function socialsOf(site: ContactChannels): Social[] {
  const channels: Social[] = [
    { key: "linkedin", label: { en: "LinkedIn", tr: "LinkedIn" }, href: site.linkedin, external: true },
    { key: "dribbble", label: { en: "Dribbble", tr: "Dribbble" }, href: site.dribbble, external: true },
    { key: "email", label: { en: "Email", tr: "E-posta" }, href: site.email ? `mailto:${site.email}` : "", external: false },
  ];
  return channels.filter((channel) => channel.href !== "");
}

/** "https://www.mertcanbakir.com" → "mertcanbakir.com" (shown on the Open Graph cards): the label drops "www.". */
export function hostOf(url: string): string {
  try {
    return new URL(url).host.replace(/^www\./, "");
  } catch {
    return url; // not an address: show it as written rather than break the image
  }
}

const INDEXED: NonNullable<Metadata["robots"]> = {
  index: true,
  follow: true,
  googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 },
};
const NOT_INDEXED: NonNullable<Metadata["robots"]> = { index: false, follow: false, googleBot: { index: false, follow: false } };

/** The robots meta tag of every page: noindex, nofollow while the panel keeps the site out of search engines. */
export function robotsMeta(indexable: boolean): NonNullable<Metadata["robots"]> {
  return indexable ? INDEXED : NOT_INDEXED;
}

/** robots.txt: everything is disallowed (and no sitemap is listed) while the site is not indexable. */
export function robotsFile(site: { url: string; indexable: boolean }): MetadataRoute.Robots {
  if (!site.indexable) return { rules: { userAgent: "*", disallow: "/" } };
  return { rules: { userAgent: "*", allow: "/" }, sitemap: `${site.url}/sitemap.xml` };
}

/** Verified numbers only — every figure appears on the CV. */
export const STATS: { value: number; prefix?: string; suffix: string; label: L }[] = [
  { value: 7, suffix: "+", label: { en: "Years designing products", tr: "Yıl ürün tasarımı" } },
  { value: 10, suffix: "+", label: { en: "Digital products delivered", tr: "Teslim edilen dijital ürün" } },
  { value: 5, suffix: "", label: { en: "Industries", tr: "Sektör" } },
  { value: 30, prefix: "~", suffix: "%", label: { en: "Faster handoff via design system", tr: "Tasarım sistemiyle daha hızlı devir" } },
];
