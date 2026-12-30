/* ============================================================
   The home page sections the panel edits, and their text fields.
   Field keys match the site dictionary (lib/i18n/dictionary.ts),
   so a section id + key points at one piece of site copy.
   Client-safe: no content imports.
   ============================================================ */
import { LIMITS, type CmsLocale, type HomeSectionId } from "@/lib/cms/schema";

type Label = Record<CmsLocale, string>;

export interface HomeField {
  key: string;
  /** Field label in the panel, per panel language. */
  label: Label;
  multiline?: boolean;
  /** Soft character limit shown as a counter. */
  limit?: number;
  hint?: Label;
}

export interface HomeSection {
  id: HomeSectionId;
  label: Label;
  description: Label;
  fields: HomeField[];
}

const field = (key: string, tr: string, en: string, extra: Partial<HomeField> = {}): HomeField => ({ key, label: { tr, en }, ...extra });

/** The section whose editor holds the stats and the approach steps: on the site both sit in "Nasıl çalışırım". */
export const STATS_SECTION: HomeSectionId = "approach";
export const STEPS_SECTION: HomeSectionId = "approach";
/** The sections whose editors hold the career lists, and which lists each one holds. */
export const CAREER_SECTIONS = {
  roots: ["productYears", "carryOver", "awards", "education"],
  caps: ["skills", "languages"],
} as const satisfies Partial<Record<HomeSectionId, readonly string[]>>;

/** The section that edits a career list ("awards" → roots), or undefined. */
export function careerSectionOf(key: string | undefined): HomeSectionId | undefined {
  if (!key) return undefined;
  const entry = Object.entries(CAREER_SECTIONS).find(([, keys]) => (keys as readonly string[]).includes(key));
  return entry ? (entry[0] as HomeSectionId) : undefined;
}

/** For copy the site never prints: screen readers announce it as the name of a button, list or menu. */
const accessibleName = (tr: string, en: string): Label => ({
  tr: `Sitede yazı olarak görünmez; ekran okuyucular ${tr} bu adla okur.`,
  en: `Not shown as text; screen readers announce ${en} with it.`,
});

export const HOME_SECTIONS: HomeSection[] = [
  {
    id: "hero",
    label: { tr: "Hero", en: "Hero" },
    description: {
      tr: "Sayfanın ilk ekranı: ana cümle ve butonlar. Ana cümle bir ya da iki satırı geçmemeli.",
      en: "The first screen: lead sentence and buttons. Keep the lead to one or two lines.",
    },
    fields: [
      field("lead", "Ana cümle", "Lead", { multiline: true, limit: LIMITS.heroLead }),
      field("leadMuted", "Ana cümle · soluk kısım", "Lead · muted part"),
      field("ctaWork", "Birincil buton", "Primary button"),
      field("ctaEmail", "E-posta butonu · erişilebilir ad", "Email button · accessible name", { hint: accessibleName("e-posta butonunu", "the email button") }),
    ],
  },
  {
    id: "work",
    label: { tr: "Seçili işler", en: "Selected work" },
    description: { tr: "Proje kartlarının üstündeki başlık ve giriş cümlesi.", en: "The heading and intro above the project cards." },
    fields: [field("title", "Başlık", "Heading"), field("intro", "Giriş cümlesi", "Intro", { multiline: true })],
  },
  {
    id: "approach",
    label: { tr: "Yaklaşım", en: "Approach" },
    description: { tr: "Çalışma biçimi: başlık, giriş, rakamlar ve adımlar.", en: "How I work: heading, lead, figures and the steps." },
    fields: [field("title", "Başlık", "Heading"), field("lead", "Giriş metni", "Lead", { multiline: true })],
  },
  {
    id: "experience",
    label: { tr: "Deneyim", en: "Experience" },
    description: { tr: "Deneyim bölümünün başlığı ve etiketleri. Roller Deneyim sayfasında düzenlenir.", en: "Heading and labels of the experience section. Roles are edited on the Experience page." },
    fields: [
      field("title", "Başlık", "Heading"),
      field("since", "Tarih aralığı", "Date range"),
      field("linkedin", "LinkedIn bağlantı metni", "LinkedIn link text"),
      field("selected", "Proje listesi · erişilebilir ad", "Project list · accessible name", { hint: accessibleName("rollerin altındaki proje listesini", "the project list under each role") }),
    ],
  },
  {
    id: "roots",
    label: { tr: "Kökler", en: "Roots" },
    description: { tr: "Endüstriyel tasarım geçmişini anlatan bölüm.", en: "The section about the industrial design background." },
    fields: [
      field("title", "Başlık", "Heading"),
      field("lead", "Giriş metni", "Lead", { multiline: true }),
      field("products", "Ürün tasarımı etiketi", "Product design label"),
      field("productsNote", "Ürün tasarımı notu", "Product design note"),
      field("carries", "Kazanımlar etiketi", "Carry-over label"),
      field("awards", "Ödüller etiketi", "Awards label"),
      field("awardsNote", "Ödüller notu", "Awards note"),
      field("education", "Eğitim etiketi", "Education label"),
    ],
  },
  {
    id: "caps",
    label: { tr: "Yetenekler", en: "Capabilities" },
    description: { tr: "Yetenekler bölümünün başlığı ve giriş metni.", en: "Heading and lead of the capabilities section." },
    fields: [
      field("title", "Başlık", "Heading"),
      field("lead", "Giriş metni", "Lead", { multiline: true }),
      field("languages", "Diller listesi · erişilebilir ad", "Languages list · accessible name", { hint: accessibleName("dil listesini", "the language list") }),
    ],
  },
  {
    id: "photos",
    label: { tr: "Fotoğraflar", en: "Photographs" },
    description: { tr: "Fotoğraf bölümünün başlığı ve giriş metni. Fotoğraflar kendi sayfasında düzenlenir.", en: "Heading and lead of the photography section. The photos are edited on their own page." },
    fields: [field("title", "Başlık", "Heading"), field("lead", "Giriş metni", "Lead", { multiline: true })],
  },
  {
    id: "contact",
    label: { tr: "İletişim", en: "Contact" },
    description: { tr: "İletişim bölümünün başlığı, giriş metni ve form metinleri.", en: "Heading, lead and form copy of the contact section." },
    fields: [
      field("title", "Başlık", "Heading"),
      field("lead", "Giriş metni", "Lead", { multiline: true }),
      field("formTitle", "Form başlığı", "Form heading"),
      field("formMuted", "Form başlığı · soluk kısım", "Form heading · muted part"),
      field("submit", "Gönder butonu", "Submit button"),
      field("note", "Form notu", "Form note"),
    ],
  },
  {
    id: "footer",
    label: { tr: "Footer", en: "Footer" },
    description: { tr: "Sayfa altı: bağlantı gruplarının adları ve başa dön metni.", en: "Page footer: names of the link groups and the back-to-top text." },
    fields: [
      field("navigate", "Gezinme menüsü · erişilebilir ad", "Navigation menu · accessible name", { hint: accessibleName("sayfa altındaki menüyü", "the footer menu") }),
      field("elsewhere", "Diğer kanallar · erişilebilir ad", "Elsewhere · accessible name", { hint: accessibleName("sosyal bağlantı listesini", "the social link list") }),
      field("top", "Başa dön metni", "Back to top text"),
    ],
  },
];

export function homeSection(id: HomeSectionId): HomeSection {
  const section = HOME_SECTIONS.find((entry) => entry.id === id);
  if (!section) throw new Error(`Unknown home section: ${id}`);
  return section;
}
