/* ============================================================
   Strings of "Çeviriler": the screen itself, and the words the
   report uses to turn a field path into a readable label.
   ============================================================ */
import type { Strings } from "./index";

/** Vocabulary of lib/cms/translation-report.ts. Keys of the field maps are field paths inside a document. */
export interface TranslationReportStrings {
  areas: { home: string; roles: string; photos: string; settings: string };
  /** "{n}" is the position, counted from 1. */
  section: string;
  stat: string;
  step: string;
  /** Joins the parts of a label: "Bölüm 6 · Giriş metni". */
  separator: string;
  projectFields: Record<string, string>;
  sectionFields: Record<string, string>;
  statFields: Record<string, string>;
  stepFields: Record<string, string>;
  roleFields: Record<string, string>;
  /** A photo with no place name yet. */
  photo: string;
  photoFields: Record<string, string>;
  settingsFields: Record<string, string>;
}

export interface TranslationsStrings {
  title: string;
  description: string;
  summary: { missing: string; perLanguage: string; overall: string };
  done: { title: string; text: string };
  areas: { title: string; complete: string; missing: string; coverage: string; open: string; openLabel: string; project: string };
  gap: { missing: string; fix: string; fixLabel: string };
  report: TranslationReportStrings;
}

export const TRANSLATIONS: Strings<TranslationsStrings> = {
  tr: {
    title: "Çeviriler",
    description: "Bir dilde dolu, diğerinde boş kalan alanlar.",
    summary: {
      missing: "{count} alan tek dilde boş",
      perLanguage: "EN: {en} · TR: {tr} boş alan",
      overall: "Tüm içerik: TR %{tr} · EN %{en}",
    },
    done: { title: "Tüm alanlar iki dilde dolu", text: "Eksik çeviri yok. Yeni bir metin eklediğinde eksikler burada listelenir." },
    areas: {
      title: "Alanlara göre durum",
      complete: "Tamam",
      missing: "{count} eksik",
      coverage: "TR %{tr} · EN %{en}",
      open: "Aç",
      openLabel: "{title} ekranını aç",
      project: "Proje · {title}",
    },
    gap: { missing: "{lang} eksik", fix: "Düzenle", fixLabel: "{label} alanını düzenle" },
    report: {
      areas: { home: "Anasayfa metinleri", roles: "Deneyim", photos: "Fotoğraflar", settings: "SEO ve ayarlar" },
      section: "Bölüm {n}",
      stat: "Sayı {n}",
      step: "Yaklaşım adımı {n}",
      separator: " · ",
      projectFields: {
        title: "Başlık",
        period: "Dönem",
        platforms: "Platformlar",
        role: "Rol",
        team: "Ekip",
        scope: "Kapsam",
        "overview.statement": "Genel bakış başlığı",
        "overview.statementMuted": "Genel bakış başlığı · soluk kısım",
        "overview.media.alt": "Genel bakış görseli · Alternatif metin",
        note: "Not",
        "live.label": "Canlı ürün · Buton metni",
        summary: "Özet",
        tags: "Etiketler",
        "seo.title": "SEO başlığı",
        "seo.description": "SEO açıklaması",
        "glance.challenge": "Kısa bakış · Zorluk",
        "glance.approach": "Kısa bakış · Yaklaşım",
        "glance.outcome": "Kısa bakış · Sonuç",
        "cover.subtitle": "Kapak · Alt başlık",
        "cover.alt": "Kapak · Alternatif metin",
      },
      sectionFields: {
        tag: "Etiket",
        title: "Başlık",
        titleMuted: "Başlık · soluk kısım",
        lead: "Giriş metni",
        note: "Not",
        chips: "Çipler",
        "aside.alt": "Yan görsel · Alternatif metin",
      },
      statFields: { label: "Etiket" },
      stepFields: { title: "Başlık", body: "Metin" },
      roleFields: { title: "Unvan", summary: "Özet" },
      photo: "Fotoğraf {n}",
      photoFields: { place: "Yer" },
      settingsFields: { role: "Rol", location: "Konum", currentTitle: "Durum satırı", seoTitle: "Sayfa başlığı", description: "Açıklama" },
    },
  },
  en: {
    title: "Translations",
    description: "Fields that are filled in one language and empty in the other.",
    summary: {
      missing: "{count} fields are empty in one language",
      perLanguage: "EN: {en} · TR: {tr} empty fields",
      overall: "All content: TR {tr}% · EN {en}%",
    },
    done: { title: "Every field is filled in both languages", text: "Nothing is missing. When you add new copy, gaps are listed here." },
    areas: {
      title: "Status by area",
      complete: "Complete",
      missing: "{count} missing",
      coverage: "TR {tr}% · EN {en}%",
      open: "Open",
      openLabel: "Open the {title} screen",
      project: "Project · {title}",
    },
    gap: { missing: "{lang} missing", fix: "Edit", fixLabel: "Edit the field {label}" },
    report: {
      areas: { home: "Home page copy", roles: "Experience", photos: "Photographs", settings: "SEO and settings" },
      section: "Section {n}",
      stat: "Stat {n}",
      step: "Approach step {n}",
      separator: " · ",
      projectFields: {
        title: "Title",
        period: "Period",
        platforms: "Platforms",
        role: "Role",
        team: "Team",
        scope: "Scope",
        "overview.statement": "Overview heading",
        "overview.statementMuted": "Overview heading · muted part",
        "overview.media.alt": "Overview image · Alt text",
        note: "Note",
        "live.label": "Live product · Button text",
        summary: "Summary",
        tags: "Tags",
        "seo.title": "SEO title",
        "seo.description": "SEO description",
        "glance.challenge": "At a glance · Challenge",
        "glance.approach": "At a glance · Approach",
        "glance.outcome": "At a glance · Outcome",
        "cover.subtitle": "Cover · Subtitle",
        "cover.alt": "Cover · Alt text",
      },
      sectionFields: {
        tag: "Tag",
        title: "Heading",
        titleMuted: "Heading · muted part",
        lead: "Lead",
        note: "Note",
        chips: "Chips",
        "aside.alt": "Side image · Alt text",
      },
      statFields: { label: "Label" },
      stepFields: { title: "Heading", body: "Body" },
      roleFields: { title: "Title", summary: "Summary" },
      photo: "Photo {n}",
      photoFields: { place: "Place" },
      settingsFields: { role: "Role", location: "Location", currentTitle: "Status line", seoTitle: "Page title", description: "Description" },
    },
  },
};
