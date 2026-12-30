/* Schema.org JSON-LD. Everything stated here is visible on the page or in the CV.
   The identity comes from the site content (the published release, or lib/site.ts). */
import type { Career } from "@/lib/career";
import type { Locale } from "@/lib/i18n/config";
import type { SiteIdentity } from "@/lib/site-content/types";
import { INDUSTRY_LABEL, type Project } from "@/lib/work";

const IN_LANGUAGE: Record<Locale, string> = { en: "en", tr: "tr" };

type Json = Record<string, unknown>;

function personId(site: SiteIdentity): string {
  return `${site.url}/#person`;
}

function websiteId(site: SiteIdentity): string {
  return `${site.url}/#website`;
}

/** "Istanbul, Turkey" (the location setting, in English for search engines) → city and country. */
function addressOf(site: SiteIdentity): Json | undefined {
  const [city = "", ...rest] = site.location.en.split(",").map((part) => part.trim());
  const country = rest.join(", ");
  if (!city) return undefined;
  return { "@type": "PostalAddress", addressLocality: city, ...(country ? { addressCountry: country } : {}) };
}

/** BCP 47 codes of the languages the panel lists by their English name; any other language is given by name. */
const LANGUAGE_CODES: Record<string, string> = {
  turkish: "tr",
  english: "en",
  german: "de",
  french: "fr",
  spanish: "es",
  italian: "it",
  russian: "ru",
  arabic: "ar",
  dutch: "nl",
  portuguese: "pt",
  japanese: "ja",
  chinese: "zh",
  korean: "ko",
};

/** The school and the languages from "Köklerim" and "Yetkinlikler", as the home page shows them. */
function careerLd(career: Career): Json {
  const school = career.education.school.en.trim() || career.education.school.tr.trim();
  const languages = career.languages
    .map((language) => language.name.en.trim() || language.name.tr.trim())
    .filter((name) => name !== "")
    .map((name) => LANGUAGE_CODES[name.toLocaleLowerCase("en")] ?? name);
  return {
    ...(school ? { alumniOf: { "@type": "CollegeOrUniversity", name: school } } : {}),
    ...(languages.length > 0 ? { knowsLanguage: languages } : {}),
  };
}

export function personLd(locale: Locale, site: SiteIdentity, career: Career): Json {
  const address = addressOf(site);
  return {
    "@type": "Person",
    "@id": personId(site),
    name: site.name,
    jobTitle: site.role[locale],
    description: site.description[locale],
    url: site.url,
    email: `mailto:${site.email}`,
    ...(address ? { address } : {}),
    ...careerLd(career),
    knowsAbout: site.knowsAbout,
    sameAs: [site.linkedin, site.dribbble].filter((profile) => profile !== ""),
  };
}

/** Home page: the site, the profile page and the person it is about. */
export function homeLd(locale: Locale, site: SiteIdentity, career: Career): Json {
  return {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "WebSite", "@id": websiteId(site), url: site.url, name: site.name, inLanguage: ["en", "tr"], publisher: { "@id": personId(site) } },
      {
        "@type": "ProfilePage",
        "@id": `${site.url}/${locale}#page`,
        url: `${site.url}/${locale}`,
        name: site.seoTitle[locale],
        inLanguage: IN_LANGUAGE[locale],
        isPartOf: { "@id": websiteId(site) },
        mainEntity: { "@id": personId(site) },
      },
      personLd(locale, site, career),
    ],
  };
}

/** Case-study page: the work itself plus its breadcrumb trail. */
export function caseStudyLd(p: Project, locale: Locale, site: SiteIdentity): Json {
  const url = `${site.url}/${locale}/work/${p.slug}`;
  const home = locale === "tr" ? "Ana sayfa" : "Home";
  const work = locale === "tr" ? "İşler" : "Work";
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CreativeWork",
        "@id": `${url}#work`,
        url,
        name: p.seo.title[locale],
        headline: p.title[locale],
        description: p.seo.description[locale],
        abstract: p.summary[locale],
        genre: locale === "tr" ? "UX/UI vaka çalışması" : "UX/UI case study",
        about: INDUSTRY_LABEL[p.industry][locale],
        keywords: p.tags[locale].join(", "),
        inLanguage: IN_LANGUAGE[locale],
        image: `${url}/opengraph-image`,
        author: { "@type": "Person", "@id": personId(site), name: site.name, url: site.url },
        sourceOrganization: { "@type": "Organization", name: p.company },
        isPartOf: { "@id": websiteId(site) },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: home, item: `${site.url}/${locale}` },
          { "@type": "ListItem", position: 2, name: work, item: `${site.url}/${locale}#work` },
          { "@type": "ListItem", position: 3, name: p.title[locale], item: url },
        ],
      },
    ],
  };
}

/** JSON for a <script type="application/ld+json">, with "<" escaped so content can never close the tag. */
export function serializeLd(data: Json): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
