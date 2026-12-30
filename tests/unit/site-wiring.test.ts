import { describe, expect, test } from "vitest";
import { PARKED_PROJECT_NAMES, PROJECT_LINKS, projectChip } from "@/lib/career";
import { SITE, hostOf, robotsFile, robotsMeta, socialsOf } from "@/lib/site";
import { contentFromCode } from "@/lib/site-content/build";
import type { SiteIdentity } from "@/lib/site-content/types";
import { caseStudyLd, homeLd, personLd, serializeLd } from "@/lib/structured-data";

const codeContent = contentFromCode();
const codeSite = codeContent.site;
const codeCareer = codeContent.career;

/** An identity as a published release could carry it: nothing in common with the code files. */
const releasedSite: SiteIdentity = {
  ...codeSite,
  name: "Ada Example",
  url: "https://ada.example",
  email: "ada@ada.example",
  linkedin: "https://www.linkedin.com/in/ada-example",
  dribbble: "",
  role: { en: "Design Lead", tr: "Tasarım Lideri" },
  seoTitle: { en: "Ada Example — Design Lead", tr: "Ada Example — Tasarım Lideri" },
  description: { en: "Designs products.", tr: "Ürün tasarlar." },
  knowsAbout: ["Design systems"],
  indexable: false,
};

function graphOf(data: Record<string, unknown>): Record<string, unknown>[] {
  return data["@graph"] as Record<string, unknown>[];
}

describe("socialsOf", () => {
  test("builds the three channels from the identity, in the order the site shows them", () => {
    const socials = socialsOf(codeSite);

    expect(socials.map((social) => social.key)).toEqual(["linkedin", "dribbble", "email"]);
    expect(socials.map((social) => social.href)).toEqual([SITE.linkedin, SITE.dribbble, `mailto:${SITE.email}`]);
    expect(socials.map((social) => social.external)).toEqual([true, true, false]);
  });

  test("follows a published identity instead of the code constants", () => {
    const socials = socialsOf({ ...releasedSite, dribbble: "https://dribbble.com/ada" });

    expect(socials.find((social) => social.key === "email")?.href).toBe("mailto:ada@ada.example");
    expect(socials.find((social) => social.key === "dribbble")?.href).toBe("https://dribbble.com/ada");
  });

  test("leaves out a channel the panel left empty", () => {
    const socials = socialsOf(releasedSite);

    expect(socials.map((social) => social.key)).toEqual(["linkedin", "email"]);
  });
});

describe("hostOf", () => {
  test("returns the host of the site address", () => {
    expect(hostOf(SITE.url)).toBe("mertcanbakir.com");
    expect(hostOf("https://ada.example/portfolio/")).toBe("ada.example");
  });

  test("returns the text unchanged when it is not an address", () => {
    expect(hostOf("not an address")).toBe("not an address");
  });
});

describe("robotsMeta", () => {
  test("asks for indexing with large previews while the site is indexable", () => {
    expect(robotsMeta(true)).toEqual({
      index: true,
      follow: true,
      googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 },
    });
  });

  test("says noindex, nofollow when the site is not indexable", () => {
    expect(robotsMeta(false)).toEqual({ index: false, follow: false, googleBot: { index: false, follow: false } });
  });
});

describe("robotsFile", () => {
  test("allows everything and points at the sitemap of the identity's address", () => {
    expect(robotsFile(codeSite)).toEqual({ rules: { userAgent: "*", allow: "/" }, sitemap: "https://www.mertcanbakir.com/sitemap.xml" });
  });

  test("disallows everything and lists no sitemap when the site is not indexable", () => {
    expect(robotsFile(releasedSite)).toEqual({ rules: { userAgent: "*", disallow: "/" } });
  });
});

describe("projectChip", () => {
  const published = [{ slug: "holacon", title: { en: "Holacon events", tr: "Holacon etkinlik" } }];

  test("links to the case study when the project is published", () => {
    expect(projectChip("holacon", published, "tr")).toEqual({ kind: "caseStudy", slug: "holacon", title: "Holacon etkinlik" });
  });

  test("shows a parked project by its name, without a link, while it is not published", () => {
    expect(projectChip("worktivity", published, "en")).toEqual({ kind: "label", name: PARKED_PROJECT_NAMES.worktivity.en, href: undefined });
  });

  test("links a project without a case study to its public page", () => {
    expect(projectChip("Mednjoy", published, "en")).toEqual({ kind: "label", name: "Mednjoy", href: PROJECT_LINKS.Mednjoy });
  });

  test("uses the role's own links once the panel saved them, also when one was taken away", () => {
    const links = { Mednjoy: "https://mednjoy.example/" };
    expect(projectChip("Mednjoy", [], "en", links)).toEqual({ kind: "label", name: "Mednjoy", href: "https://mednjoy.example/" });
    expect(projectChip("Packaging Source", [], "en", links)).toEqual({ kind: "label", name: "Packaging Source", href: undefined });
  });

  test("never links a chip to an address that is not https", () => {
    expect(projectChip("Mednjoy", [], "en", { Mednjoy: "javascript:alert(1)" })).toEqual({ kind: "label", name: "Mednjoy", href: undefined });
  });

  test("shows an unknown project as a plain label", () => {
    expect(projectChip("TradeBuddy", [], "en")).toEqual({ kind: "label", name: "TradeBuddy", href: undefined });
  });

  test("resolves every chip of the code content the way the site shows it today", () => {
    const chips = codeContent.roles.flatMap((role) => role.selected.map((key) => projectChip(key, codeContent.projects, "en")));
    const linked = chips.flatMap((chip) => (chip.kind === "caseStudy" ? [chip.slug] : []));

    expect(linked).toEqual(codeContent.roles.flatMap((role) => role.selected.filter((key) => codeContent.projects.some((p) => p.slug === key))));
    expect(chips).toHaveLength(codeContent.roles.reduce((total, role) => total + role.selected.length, 0));
  });
});

describe("structured data", () => {
  test("describes the person from the identity it is given", () => {
    const person = personLd("tr", releasedSite, codeCareer);

    expect(person).toMatchObject({
      "@id": "https://ada.example/#person",
      name: "Ada Example",
      jobTitle: "Tasarım Lideri",
      description: "Ürün tasarlar.",
      url: "https://ada.example",
      email: "mailto:ada@ada.example",
      knowsAbout: ["Design systems"],
    });
    expect(person.sameAs).toEqual(["https://www.linkedin.com/in/ada-example"]);
  });

  test("takes the person's city and country from the location setting, and leaves the address out without one", () => {
    expect(personLd("tr", { ...releasedSite, location: { en: "Berlin, Germany", tr: "Berlin, Almanya" } }, codeCareer).address).toEqual({
      "@type": "PostalAddress",
      addressLocality: "Berlin",
      addressCountry: "Germany",
    });
    expect(personLd("en", { ...releasedSite, location: { en: "", tr: "" } }, codeCareer)).not.toHaveProperty("address");
  });

  test("takes the school and the languages from the career lists", () => {
    const career = {
      ...codeCareer,
      education: { ...codeCareer.education, school: { en: "Bauhaus University", tr: "Bauhaus Üniversitesi" } },
      languages: [
        { name: { en: "Turkish", tr: "Türkçe" }, level: { en: "Native", tr: "Anadil" } },
        { name: { en: "Swahili", tr: "Svahili" }, level: { en: "A1", tr: "A1" } },
      ],
    };
    const person = personLd("en", codeSite, career);

    expect(person.alumniOf).toEqual({ "@type": "CollegeOrUniversity", name: "Bauhaus University" });
    expect(person.knowsLanguage).toEqual(["tr", "Swahili"]);
  });

  test("leaves the school and the languages out when the lists are empty", () => {
    const career = { ...codeCareer, education: { ...codeCareer.education, school: { en: "", tr: "" } }, languages: [] };
    const person = personLd("en", codeSite, career);

    expect(person).not.toHaveProperty("alumniOf");
    expect(person).not.toHaveProperty("knowsLanguage");
  });

  test("keeps today's school and languages for the code content", () => {
    expect(personLd("en", codeSite, codeCareer)).toMatchObject({
      alumniOf: { "@type": "CollegeOrUniversity", name: "Marmara University" },
      knowsLanguage: ["tr", "en", "de"],
    });
  });

  test("keeps today's person for the code content", () => {
    expect(personLd("en", codeSite, codeCareer)).toMatchObject({
      "@id": `${SITE.url}/#person`,
      name: SITE.name,
      jobTitle: SITE.role.en,
      sameAs: [SITE.linkedin, SITE.dribbble],
    });
  });

  test("ties the home page, the site and the person together under the identity's address", () => {
    const [website, page, person] = graphOf(homeLd("en", releasedSite, codeCareer));

    expect(website).toMatchObject({ "@id": "https://ada.example/#website", url: "https://ada.example", name: "Ada Example" });
    expect(page).toMatchObject({
      "@id": "https://ada.example/en#page",
      url: "https://ada.example/en",
      name: "Ada Example — Design Lead",
      isPartOf: { "@id": "https://ada.example/#website" },
      mainEntity: { "@id": "https://ada.example/#person" },
    });
    expect(person["@id"]).toBe("https://ada.example/#person");
  });

  test("places a case study and its breadcrumbs under the identity's address", () => {
    const project = codeContent.projects[0];
    const [work, breadcrumbs] = graphOf(caseStudyLd(project, "en", releasedSite));
    const url = `https://ada.example/en/work/${project.slug}`;

    expect(work).toMatchObject({
      "@id": `${url}#work`,
      url,
      headline: project.title.en,
      image: `${url}/opengraph-image`,
      author: { "@id": "https://ada.example/#person", name: "Ada Example", url: "https://ada.example" },
    });
    expect((breadcrumbs.itemListElement as { item: string }[]).map((crumb) => crumb.item)).toEqual(["https://ada.example/en", "https://ada.example/en#work", url]);
  });

  test("escapes < so content can never close the script tag", () => {
    expect(serializeLd({ name: "</script>" })).toBe('{"name":"\\u003c/script>"}');
  });
});
