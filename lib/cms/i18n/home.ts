/* ============================================================
   Strings of "Anasayfa". Section names, descriptions and field
   labels live with the fields in lib/cms/home-config.ts.
   ============================================================ */
import type { CmsLocale } from "@/lib/cms/schema";
import type { Strings } from "./index";

interface RowListStrings {
  title: string;
  description: string;
  /** Name of one row, e.g. "Sayı 2". */
  row: string;
  add: string;
  remove: string;
  drag: string;
  empty: string;
}

export interface HomeStrings {
  title: string;
  description: string;
  /** `drag` names the handle of a section; `orderHint` says what cannot be moved. */
  sections: { heading: string; hasErrors: string; drag: string; orderHint: string };
  /** Toast after "Geri al". */
  restored: string;
  stats: RowListStrings & { value: string };
  steps: RowListStrings;
  /** The lists of "Kökler" and "Yetenekler" (lib/cms/schema.ts, careerSchema). */
  career: { roots: string; rootsDescription: string; caps: string; capsDescription: string; figureHint: string; highlight: string; highlightHint: string; untitledAward: string };
}

export const HOME: Strings<HomeStrings> = {
  tr: {
    title: "Anasayfa",
    description: "Bölümlerin metinleri ve sayfadaki sırası.",
    sections: { heading: "Bölümler", hasErrors: "Hatalı alan var", drag: "{name}: sırayı değiştirmek için sürükle", orderHint: "Sırayı tutamaçtan sürükleyerek değiştir. Hero hep başta, footer hep sonda kalır." },
    restored: "Önceki sürüm geri yüklendi.",
    stats: {
      title: "Sayılar",
      // "dört" is LIMITS.stats; update the sentence if the limit changes.
      description: "“Nasıl çalışırım” bölümündeki sayaçlar. Yalnızca CV'de geçen, doğrulanmış sayılar; en fazla dört satır.",
      value: "Değer",
      row: "Sayı {n}",
      add: "Sayı ekle",
      remove: "{n}. sayıyı sil",
      drag: "{n}. sayı: sırayı değiştirmek için sürükle",
      empty: "Henüz sayı yok. Hero'nun altında sayaç görünmez.",
    },
    steps: {
      title: "Adımlar",
      description: "Yaklaşım bölümündeki adımlar. Sitede bu sırayla görünür; en fazla {limit} adım.",
      row: "Adım {n}",
      add: "Adım ekle",
      remove: "{n}. adımı sil",
      drag: "{n}. adım: sırayı değiştirmek için sürükle",
      empty: "Henüz adım yok.",
    },
    career: {
      roots: "Rakam, kazanımlar, ödüller ve eğitim",
      rootsDescription: "Kökler bölümündeki kartların içeriği. Boş bıraktığın satırlar sitede görünmez.",
      caps: "Yetkinlik grupları ve diller",
      capsDescription: "İlk grup koyu kartta büyük, diğerleri altında beyaz kartlarda görünür. Boş bıraktığın satırlar sitede görünmez.",
      figureHint: "Ürün tasarımı kartındaki büyük rakam, örnek: 7+. Rakamdan sonra gelen kısım vurgu rengiyle yazılır.",
      highlight: "Öne çıkan ödüller",
      highlightHint: "İşaretlediğin ödüllerin sonucu sitede vurgu rengiyle yazılır, örneğin birincilikler.",
      untitledAward: "Adsız ödül {n}",
    },
  },
  en: {
    title: "Home page",
    description: "The copy of the sections and their order on the page.",
    sections: { heading: "Sections", hasErrors: "Has invalid fields", drag: "{name}: drag to reorder", orderHint: "Drag a handle to change the order. The hero stays first and the footer last." },
    restored: "The previous version is back.",
    stats: {
      title: "Numbers",
      description: "The counters in the “How I work” section. Only verified numbers that appear in the CV; four rows at most.",
      value: "Value",
      row: "Number {n}",
      add: "Add number",
      remove: "Delete number {n}",
      drag: "Number {n}: drag to reorder",
      empty: "No numbers yet. The hero shows no counters.",
    },
    steps: {
      title: "Steps",
      description: "The steps of the approach section. They appear on the site in this order; {limit} steps at most.",
      row: "Step {n}",
      add: "Add step",
      remove: "Delete step {n}",
      drag: "Step {n}: drag to reorder",
      empty: "No steps yet.",
    },
    career: {
      roots: "Figure, carry-overs, awards and education",
      rootsDescription: "What the cards of the Roots section hold. Rows left empty are not shown on the site.",
      caps: "Capability groups and languages",
      capsDescription: "The first group is set large on the dark card, the others on white cards under it. Rows left empty are not shown on the site.",
      figureHint: "The big figure on the product design card, e.g. 7+. What follows the number is set in the accent colour.",
      highlight: "Highlighted awards",
      highlightHint: "The result of the awards you tick is set in the accent colour on the site, e.g. first places.",
      untitledAward: "Untitled award {n}",
    },
  },
};

/** Labels of content fields: the Turkish column is labelled in Turkish, the English one in English. */
export const HOME_FIELD_LABELS: Record<"statLabel" | "stepTitle" | "stepBody", Record<CmsLocale, string>> = {
  statLabel: { tr: "Etiket · Türkçe", en: "Label · English" },
  stepTitle: { tr: "Başlık", en: "Title" },
  stepBody: { tr: "Metin", en: "Text" },
};
