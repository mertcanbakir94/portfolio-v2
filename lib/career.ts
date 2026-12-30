/* ============================================================
   Career content (EN/TR) — from the CV, kept short on purpose.
   ============================================================ */
import type { L, Locale } from "@/lib/i18n/config";

export interface Role {
  title: L;
  company: string;
  start: L;
  end: L;
  summary: L;
  /** project names; those with a case study link to it */
  selected: string[];
  /**
   * Public pages of the projects in `selected` that have no case study, as set in the panel.
   * Absent for roles the panel has not saved with links: those use PROJECT_LINKS.
   */
  links?: Record<string, string>;
}

/** Industrial products from the CV — listed under KAR Design in Experience. */
export const INDUSTRIAL: string[] = [
  "Robee",
  "Galensense",
  "Ermaksan Fibermak",
  "KIDES",
  "Karmetal Machines",
  "Yılmaz Machines",
  "SMS-TORK Actuator",
];

/**
 * Public pages for projects listed in Experience, taken from the links in the CV
 * (checked 2026-11-10). Projects with a case study link to it instead.
 * TradeBuddy (trade-buddy.ai) and Instafollowers (instafollowers.co) are left out: no DNS record.
 */
export const PROJECT_LINKS: Record<string, string> = {
  Robee: "https://www.tekhnelogos.com/urunlerimiz/robee",
  Galensense: "https://www.tekhnelogos.com/urunlerimiz/galensense",
  "Ermaksan Fibermak": "https://kardesign.com.tr/tr/solutions/fibermak-gen-5/",
  KIDES: "https://kardesign.com.tr/tr/solutions/kides-tr/",
  "Karmetal Machines": "https://kardesign.com.tr/tr/solutions/vega-650-tr/",
  "Yılmaz Machines": "https://kardesign.com.tr/tr/solutions/aim-3410-tr/",
  "SMS-TORK Actuator": "https://ifdesign.com/en/winner-ranking/project/tmea/553057",
  Mednjoy: "https://www.mednjoy.com/",
  "Packaging Source": "https://packagingsource.co.uk/",
};

/** The PROJECT_LINKS entries of a role's projects: where the panel's link fields start. */
export function linksFor(selected: readonly string[]): Record<string, string> {
  return Object.fromEntries(selected.filter((key) => PROJECT_LINKS[key] !== undefined).map((key) => [key, PROJECT_LINKS[key]]));
}

/**
 * Projects whose case studies are off the site for now (lib/projects/archive). Experience still lists
 * them by slug: the chip shows this name without a link, and links to the case study again once it is back.
 */
export const PARKED_PROJECT_NAMES: Record<string, L> = {
  "online-healthcare-platform": { en: "Online Healthcare Platform", tr: "Online Sağlık Platformu" },
  holacon: { en: "Holacon", tr: "Holacon" },
  "sipsak-kurye": { en: "Şipşak Kurye", tr: "Şipşak Kurye" },
  worktivity: { en: "Worktivity", tr: "Worktivity" },
};

/** A project chip in Experience: a link to its case study, or a label (linked to its public page when it has one). */
export type ProjectChip = { kind: "caseStudy"; slug: string; title: string } | { kind: "label"; name: string; href: string | undefined };

/** What a chip needs to know about a published project. */
export interface PublishedProject {
  slug: string;
  title: L;
}

/**
 * How one entry of `Role.selected` is shown. A published project links to its case study; anything else
 * shows its name (the parked name for a slug whose case study is off the site) with its public page, if any:
 * the role's own `links` once the panel saved them, PROJECT_LINKS before that.
 */
export function projectChip(key: string, published: readonly PublishedProject[], locale: Locale, links: Readonly<Record<string, string>> = PROJECT_LINKS): ProjectChip {
  const caseStudy = published.find((project) => project.slug === key);
  if (caseStudy) return { kind: "caseStudy", slug: caseStudy.slug, title: caseStudy.title[locale] };
  const href = Object.hasOwn(links, key) && /^https:\/\//.test(links[key]) ? links[key] : undefined;
  return { kind: "label", name: PARKED_PROJECT_NAMES[key]?.[locale] ?? key, href };
}

export const EXPERIENCE: Role[] = [
  {
    title: { en: "Product UI/UX Designer", tr: "Ürün UI/UX Tasarımcısı" },
    company: "Elratech Software",
    start: { en: "Sep 2025", tr: "Eyl 2025" },
    end: { en: "Nov 2026", tr: "Kas 2026" },
    summary: {
      en: "I owned UX/UI for an online healthcare platform serving doctors, psychologists and dietitians on web and mobile. The shared design system I built cut design-to-development handoff for new screens by ~30%. I also led the brand identity and its marketing assets.",
      tr: "Doktor, psikolog ve diyetisyenlere web ve mobilde hizmet veren online bir sağlık platformunun UX/UI'ından sorumluydum. Kurduğum ortak tasarım sistemi, yeni ekranlarda tasarımdan geliştirmeye devir süresini ~%30 kısalttı. Marka kimliğini ve pazarlama görsellerini de yönettim.",
    },
    selected: ["online-healthcare-platform"],
  },
  {
    title: { en: "UI/UX Designer", tr: "UI/UX Tasarımcı" },
    company: "Jengal Software",
    start: { en: "Jan 2024", tr: "Oca 2024" },
    end: { en: "Apr 2025", tr: "Nis 2025" },
    summary: {
      en: "Owned the web and mobile UX/UI of the company's two core in-house products: flows, wireframes, prototypes and responsive final UI. Led most projects solo and worked side by side with developers on handoff and design QA.",
      tr: "Şirketin kendi geliştirdiği iki ana ürünün web ve mobil UX/UI'ını üstlendim: akışlar, wireframe'ler, prototipler ve responsive son arayüz. Projelerin çoğunu tek başıma yürüttüm; geliştiriciye devir ve tasarım QA süreçlerinde geliştirme ekibiyle birlikte çalıştım.",
    },
    selected: ["Dopinger", "Instafollowers"],
  },
  {
    title: { en: "UI/UX Designer", tr: "UI/UX Tasarımcı" },
    company: "Internative Software",
    start: { en: "Jan 2022", tr: "Oca 2022" },
    end: { en: "Oct 2023", tr: "Eki 2023" },
    summary: {
      en: "Worked on 10+ digital products across 6 industries, most of them designed from scratch. Covered the full lifecycle with cross-functional teams, from user flow planning and wireframes to prototypes and final visual design.",
      tr: "6 sektörde 10'dan fazla dijital ürün üzerinde çalıştım; çoğunu sıfırdan tasarladım. Kullanıcı akışı planlamasından wireframe, prototip ve son görsel tasarıma kadar tüm süreci fonksiyonlar arası ekiplerle yürüttüm.",
    },
    selected: ["holacon", "sipsak-kurye", "worktivity", "Mednjoy", "TradeBuddy", "Packaging Source"],
  },
  {
    title: { en: "Industrial Designer", tr: "Endüstriyel Tasarımcı" },
    company: "KAR Design",
    start: { en: "Jan 2019", tr: "Oca 2019" },
    end: { en: "Jun 2021", tr: "Haz 2021" },
    summary: {
      en: "Took 7+ industrial products from concept to production: manufacturing machines, electronic devices and technical equipment. Produced concepts, 3D models and technical drawings, and supported prototyping with engineering and manufacturing teams.",
      tr: "Üretim makineleri, elektronik cihazlar ve teknik ekipmanlardan oluşan 7'den fazla endüstriyel ürünü konseptten üretime taşıdım. Konsept, 3D model ve teknik çizimleri hazırladım; mühendislik ve üretim ekipleriyle prototip sürecini destekledim.",
    },
    selected: INDUSTRIAL,
  },
];

export const APPROACH: { title: L; body: L }[] = [
  {
    title: { en: "Research", tr: "Araştır" },
    body: {
      en: "Interviews, usability tests and A/B tests decide what is worth designing.",
      tr: "Neyin tasarlanmaya değer olduğuna görüşmeler, kullanılabilirlik ve A/B testleri karar verir.",
    },
  },
  {
    title: { en: "Structure", tr: "Yapılandır" },
    body: {
      en: "User flows and information architecture come before pixels, while change is still cheap.",
      tr: "Değişiklik yapmak henüz ucuzken, pikselden önce kullanıcı akışları ve bilgi mimarisi kurulur.",
    },
  },
  {
    title: { en: "Prototype", tr: "Prototiple" },
    body: {
      en: "The riskiest interactions are prototyped in Figma and tested before anyone builds them.",
      tr: "En riskli etkileşimler, geliştirme başlamadan önce Figma'da prototiplenir ve test edilir.",
    },
  },
  {
    title: { en: "Systemise", tr: "Sistemleştir" },
    body: {
      en: "A shared design system, clear handoff and design QA keep what ships true to the design.",
      tr: "Ortak tasarım sistemi, net bir devir ve tasarım QA, yayına çıkan ürünün tasarıma sadık kalmasını sağlar.",
    },
  },
];

export const SKILLS: { group: L; items: L<string[]> }[] = [
  {
    group: { en: "UX/UI design", tr: "UX/UI tasarım" },
    items: {
      en: ["User research", "Usability testing", "A/B testing", "Design thinking", "User flows", "Information architecture", "Wireframing", "Prototyping", "Interaction design", "Design systems", "Responsive design", "Accessibility", "Web & mobile UI"],
      tr: ["Kullanıcı araştırması", "Kullanılabilirlik testi", "A/B testi", "Tasarım odaklı düşünme", "Kullanıcı akışları", "Bilgi mimarisi", "Wireframe", "Prototipleme", "Etkileşim tasarımı", "Tasarım sistemleri", "Responsive tasarım", "Erişilebilirlik", "Web ve mobil arayüz"],
    },
  },
  {
    group: { en: "Collaboration", tr: "İş birliği" },
    items: {
      en: ["Cross-functional teamwork", "Developer handoff", "Design QA", "Stakeholder communication", "Agile / Scrum", "Design documentation"],
      tr: ["Fonksiyonlar arası ekip çalışması", "Geliştiriciye devir", "Tasarım QA", "Paydaş iletişimi", "Agile / Scrum", "Tasarım dokümantasyonu"],
    },
  },
  {
    group: { en: "Design tools", tr: "Tasarım araçları" },
    items: {
      en: ["Figma", "Adobe XD", "Sketch", "Illustrator", "Photoshop", "After Effects"],
      tr: ["Figma", "Adobe XD", "Sketch", "Illustrator", "Photoshop", "After Effects"],
    },
  },
  {
    group: { en: "3D & product", tr: "3D ve ürün" },
    items: {
      en: ["3D modelling", "SolidWorks", "Rhinoceros", "3ds Max", "Alias", "KeyShot", "V-Ray", "Corona Renderer", "3D printing"],
      tr: ["3D modelleme", "SolidWorks", "Rhinoceros", "3ds Max", "Alias", "KeyShot", "V-Ray", "Corona Renderer", "3D baskı"],
    },
  },
];


/** Newest first; within a year, the higher placing first. */
export const AWARDS: { title: L; result: L; year: string; first?: boolean }[] = [
  { title: { en: "IDDMIB Design Together", tr: "IDDMIB Design Together" }, result: { en: "3rd Place", tr: "Üçüncülük" }, year: "2018" },
  { title: { en: "Unilever Designathon", tr: "Unilever Designathon" }, result: { en: "Mention", tr: "Mansiyon" }, year: "2018" },
  { title: { en: "DesignNow — Istanbul Taxi", tr: "DesignNow — İstanbul Taksi" }, result: { en: "1st Place", tr: "Birincilik" }, year: "2017", first: true },
  { title: { en: "Zeki Yurtbay Ceramic Design", tr: "Zeki Yurtbay Seramik Tasarım" }, result: { en: "3rd Place", tr: "Üçüncülük" }, year: "2017" },
  { title: { en: "Plastic & Metal Packaging Design", tr: "Plastik ve Metal Ambalaj Tasarımı" }, result: { en: "Mention", tr: "Mansiyon" }, year: "2016" },
];

export const EDUCATION = {
  degree: { en: "BSc Industrial Product Design", tr: "Endüstriyel Ürün Tasarımı Lisans" } as L,
  school: { en: "Marmara University", tr: "Marmara Üniversitesi" } as L,
  period: "2012 — 2018",
};

export const LANGUAGES: { name: L; level: L }[] = [
  { name: { en: "Turkish", tr: "Türkçe" }, level: { en: "Native", tr: "Anadil" } },
  { name: { en: "English", tr: "İngilizce" }, level: { en: "B2", tr: "B2" } },
  { name: { en: "German", tr: "Almanca" }, level: { en: "A1.2", tr: "A1.2" } },
];

/** What the industrial-design background brings to UX/UI work (CV: "transferable strengths"). */
export const CARRY_OVER: L<string[]> = {
  en: ["User research", "Ergonomics", "Iterative prototyping", "Working with engineering"],
  tr: ["Kullanıcı araştırması", "Ergonomi", "İteratif prototipleme", "Mühendislikle iş birliği"],
};

/** The big figure on the product design card in "Köklerim". */
export const PRODUCT_YEARS = "7+";

/** The career lists the home page shows ("Köklerim" and "Yetkinlikler"), as the panel stores them. */
export interface Career {
  productYears: string;
  carryOver: L<string[]>;
  awards: { year: string; title: L; result: L; first?: boolean }[];
  education: { degree: L; school: L; period: string };
  skills: { group: L; items: L<string[]> }[];
  languages: { name: L; level: L }[];
}

const copyL = (value: L): L => ({ en: value.en, tr: value.tr });
const copyList = (value: L<string[]>): L<string[]> => ({ en: [...value.en], tr: [...value.tr] });

/** The lists as written in this file: what the site and the panel show until the panel saves its own. */
export function careerFromCode(): Career {
  return {
    productYears: PRODUCT_YEARS,
    carryOver: copyList(CARRY_OVER),
    awards: AWARDS.map((award) => ({ year: award.year, title: copyL(award.title), result: copyL(award.result), ...(award.first ? { first: true } : {}) })),
    education: { degree: copyL(EDUCATION.degree), school: copyL(EDUCATION.school), period: EDUCATION.period },
    skills: SKILLS.map((skill) => ({ group: copyL(skill.group), items: copyList(skill.items) })),
    languages: LANGUAGES.map((language) => ({ name: copyL(language.name), level: copyL(language.level) })),
  };
}
