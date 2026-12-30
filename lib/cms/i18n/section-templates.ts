/* Words of the "Bölüm ekle" picker (components/panel/projects/section-picker.tsx): one line per section template, and the picker's own labels. */
import type { CmsLocale, Localized } from "@/lib/cms/schema";
import type { TemplateId } from "@/lib/cms/section-templates";

/** What a section made from each template holds, in a few words: the line under the template's name. */
export const TEMPLATE_DESCRIPTIONS: Readonly<Record<TemplateId, Localized>> = {
  role: { tr: "Projedeki rolünüz ve üstlendiğiniz işler", en: "Your role and what you took on" },
  team: { tr: "Ekip üyeleri ve birlikte nasıl çalışıldığı", en: "Who was on the team and how you worked together" },
  background: { tr: "Projenin bağlamı, yanında bir görsel", en: "The project's context, with an image beside it" },
  problem: { tr: "Çözülecek sorun, vurgulu bir kutuda", en: "The problem to solve, in a highlighted box" },
  goals: { tr: "Numaralı hedef kartları", en: "Numbered goal cards" },
  research: { tr: "Yöntemler ve bulgular, kartlarda", en: "Methods and findings, on cards" },
  "user-research": { tr: "Bir kullanıcı alıntısı ve öne çıkan bulgular", en: "A user quote and the key findings" },
  competitors: { tr: "Rakipleri karşılaştıran tablo", en: "A table that compares competitors" },
  personas: { tr: "Persona kartları: hedefler ve sıkıntılar", en: "Persona cards: goals and frustrations" },
  journey: { tr: "Aşama aşama yolculuk ve duygu durumu", en: "The journey stage by stage, with how it feels" },
  process: { tr: "Numaralı süreç adımları", en: "Numbered process steps" },
  ia: { tr: "Sayfa ve menü yapısını gösteren sütunlar", en: "Columns that show the pages and menus" },
  flows: { tr: "Adımları numaralı kartlarla gösteren akış", en: "A flow told in numbered cards" },
  wireframes: { tr: "Düşük çözünürlüklü ekran taslakları", en: "Low-fidelity screen sketches" },
  exploration: { tr: "Denenen seçenekler, yan yana", en: "The options you tried, side by side" },
  testing: { tr: "Test sonuçları ve gözlemler", en: "Test results and observations" },
  iterations: { tr: "Önce ve sonra karşılaştırması", en: "A before-and-after comparison" },
  decisions: { tr: "Karar, yerine seçilmeyen ve gerekçesi", en: "The decision, what it replaced and why" },
  solution: { tr: "Nihai tasarım, büyük bir görselle", en: "The final design, with a large image" },
  "key-screens": { tr: "Yan yana öne çıkan ekranlar", en: "Key screens side by side" },
  "ui-design": { tr: "Arayüz ekranları, büyük görseller", en: "Interface screens as large images" },
  "visual-design": { tr: "Renkler, tipografi ve bileşenler", en: "Colours, type and components" },
  prototyping: { tr: "Etkileşimler ve ekranlar arası geçiş", en: "Interactions and moving between screens" },
  outcomes: { tr: "Sonuçlar, büyük rakamlarla", en: "Results, with large figures" },
  learnings: { tr: "Öğrenimler ve sonraki adımlar", en: "What you learned and what comes next" },

  // extra templates: general layouts
  "stat-strip": { tr: "Öne çıkan rakamlar, dört kartta", en: "Key figures on four cards" },
  "problem-solution": { tr: "Problem ve çözüm, yan yana iki kart", en: "Problem and solution on two cards side by side" },
  phases: { tr: "Numaralı fazlar ve her fazın teslimleri", en: "Numbered phases and what each delivered" },
  "single-image": { tr: "Behance gibi: bölümün tamamı tek bir görsel", en: "Like Behance: one image is the whole section" },
  "annotated-screen": { tr: "Numaralı açıklamalar; ekranı “Yan görsel” alanından seçin", en: "Numbered notes; pick the screen as the side image" },
  "feature-story": { tr: "Bir özellik: kısa metin ve iki ekran", en: "One feature: short copy and two screens" },
  "clip-beside": { tr: "Kendi ilerleyen adımlar, yanında telefon videosu", en: "Steps that advance on their own, beside a phone video" },
  "clip-above": { tr: "Kendi ilerleyen numaralı adımlar, altında geniş video", en: "Numbered steps that advance on their own, above a wide video" },
  "theme-compare": { tr: "Aynı ekran, açık ve koyu temada", en: "The same screen in light and dark" },
  foundations: { tr: "Renkler, yazı stilleri ve bileşen rakamları", en: "Colours, type styles and component counts" },
  gallery: { tr: "Dörtlü sıralarda ekranlar", en: "Screens in rows of four" },
  "before-after": { tr: "Ölçüt, önceki ve sonraki değer tablosu", en: "Measure, before and after" },
  testimonial: { tr: "Bir paydaş ya da kullanıcı alıntısı", en: "A quote from a stakeholder or user" },
  roadmap: { tr: "Şimdi, sonra, ileride", en: "Now, next, later" },

  // extra templates: UX methods
  hmw: { tr: "Problem cümlesi ve “Nasıl yapabiliriz?” soruları", en: "A problem statement and How-might-we questions" },
  assumptions: { tr: "Varsayım, nasıl sınandığı ve sonuç tablosu", en: "Assumption, how it was tested and the result" },
  survey: { tr: "Anket rakamları ve öne çıkan bulgular", en: "Survey figures and the key findings" },
  interviews: { tr: "Bir alıntı ve görüşmelerden çıkan içgörüler", en: "A quote and the insights from interviews" },
  affinity: { tr: "Notlar temalara göre gruplanmış", en: "Notes grouped into themes" },
  "empathy-map": { tr: "Söylüyor, düşünüyor, yapıyor, hissediyor", en: "Says, thinks, does, feels" },
  heuristic: { tr: "İlke, sorun ve önem derecesi tablosu", en: "Heuristic, issue and severity" },
  "user-stories": { tr: "“… olarak … istiyorum” kartları", en: "“As a … I want …” cards" },
  principles: { tr: "Kararlara yön veren numaralı ilkeler", en: "Numbered principles behind the decisions" },
  moscow: { tr: "Olmazsa olmaz, olmalı, olabilir, bu sürümde yok", en: "Must, should, could, won't" },
  "usability-findings": { tr: "Bulgu, önem derecesi ve çözüm tablosu", en: "Finding, severity and fix" },
  "ab-test": { tr: "İki sürüm yan yana ve rakamları", en: "Two versions side by side with their figures" },
  accessibility: { tr: "Kontrol listesi ve uygunluk tablosu", en: "A checklist and a compliance table" },
  retro: { tr: "İyi gidenler ve gelişecekler, iki sütunda", en: "What went well and what to improve" },
};

export interface SectionPickerWords {
  title: string;
  description: string;
  all: string;
  /** The chip that keeps only the UX research and testing methods. */
  ux: string;
  /** Badge on a UX method's card. */
  uxBadge: string;
  search: string;
  /** Read out with the number of templates found. */
  results: string;
  noResults: string;
  used: string;
  selected: string;
  selectedHint: string;
  /** For a template that fills the section's label. */
  selectedHintLabel: string;
  noneSelected: string;
  noneSelectedHint: string;
  confirm: string;
}

export const SECTION_PICKER: Record<CmsLocale, SectionPickerWords> = {
  tr: {
    title: "Bölüm ekle",
    description: "Bir şablon seçin. Bölüm eklendikten sonra içeriğini bölüm formunda doldurursunuz.",
    all: "Tümü",
    ux: "UX yöntemleri",
    uxBadge: "UX yöntemi",
    search: "Şablon ara",
    results: "{count} şablon",
    noResults: "Bu aramayla eşleşen şablon yok.",
    used: "Projede var",
    selected: "Seçilen şablon: {name}",
    selectedHint: "{chapter} bölümüne girer · listenin sonuna eklenir",
    selectedHintLabel: "{chapter} bölümüne girer · “{label}” etiketiyle, listenin sonuna eklenir",
    noneSelected: "Henüz şablon seçilmedi",
    noneSelectedHint: "Bir kartı tıklayın ya da ok tuşlarıyla seçin.",
    confirm: "Bölümü ekle",
  },
  en: {
    title: "Add section",
    description: "Pick a template. Once the section is added, you fill in its content in the section form.",
    all: "All",
    ux: "UX methods",
    uxBadge: "UX method",
    search: "Search templates",
    results: "{count} templates",
    noResults: "No template matches this search.",
    used: "In project",
    selected: "Selected template: {name}",
    selectedHint: "Goes into {chapter} · added at the end of the list",
    selectedHintLabel: "Goes into {chapter} · labelled “{label}”, added at the end of the list",
    noneSelected: "No template selected yet",
    noneSelectedHint: "Click a card or choose one with the arrow keys.",
    confirm: "Add section",
  },
};
