/* ============================================================
   Worktivity — archived case study (2026-11-22).
   Taken off the site: for now the work list shows Tovivu only, and
   projects return rewritten in Tovivu's case-study format
   (lib/projects/tovivu.ts). Nothing imports this file. To bring it
   back as it is, add WORKTIVITY to BASE_PROJECTS in lib/work.ts; its
   image slots are still in lib/work-media.ts and its chip in the
   Experience section becomes a link again by itself.
   ============================================================ */
import type { L } from "@/lib/i18n/config";
import type { Project } from "@/lib/work";

const same = (s: string): L => ({ en: s, tr: s });
const CROSS_TEAM: L = { en: "Cross-functional product team", tr: "Fonksiyonlar arası ürün ekibi" };

export const WORKTIVITY: Project = {
  slug: "worktivity",
  title: same("Worktivity"),
  company: "Internative Software",
  period: same("2022 — 2023"),
  industry: "saas",
  platforms: { en: ["Web"], tr: ["Web"] },
  role: { en: "UI/UX Designer", tr: "UI/UX Tasarımcı" },
  team: CROSS_TEAM,
  summary: {
    en: "A B2B workforce productivity product. I turned dense workforce data into dashboards and reports managers can read quickly.",
    tr: "İş gücü verimliliği için geliştirilen bir B2B ürün. Yoğun iş gücü verisini yöneticilerin hızla okuyabildiği panolara ve raporlara dönüştürdüm.",
  },
  seo: {
    title: { en: "Worktivity — B2B Dashboard UX Case Study", tr: "Worktivity — B2B Pano UX Vaka Çalışması" },
    description: {
      en: "B2B SaaS dashboard UX case study: information architecture for dense workforce data, answer-first views and reusable data components for Worktivity.",
      tr: "B2B SaaS pano (dashboard) UX vaka çalışması: yoğun iş gücü verisi için bilgi mimarisi, önce cevabı gösteren ekranlar ve ortak veri bileşenleri.",
    },
  },
  glance: {
    challenge: {
      en: "Data shown isn't data understood: managers need the answer first and the detail only when they ask for it.",
      tr: "Gösterilen veri, anlaşılan veri değildir: yöneticiler önce cevabı, detayı ise yalnızca istediklerinde görmeli.",
    },
    approach: {
      en: "Order views by the manager's question, reveal detail progressively and build data components once.",
      tr: "Ekranları yöneticinin sorusuna göre sırala, detayı kademeli göster, veri bileşenlerini bir kez kur.",
    },
    outcome: {
      en: "Complex workforce data in a calmer, streamlined interface.",
      tr: "Karmaşık iş gücü verisi daha sakin ve sade bir arayüzde.",
    },
  },
  sections: [
    {
      type: "role",
      lead: {
        en: "I structured the product's data and designed its dashboards and reports.",
        tr: "Ürünün veri yapısını kurguladım; panolarını ve raporlarını tasarladım.",
      },
      blocks: [
        {
          kind: "list",
          style: "chips",
          items: {
            en: ["Information architecture", "Dashboard & report UI", "Reusable data components"],
            tr: ["Bilgi mimarisi", "Pano ve rapor arayüzü", "Yeniden kullanılabilir veri bileşenleri"],
          },
        },
      ],
    },
    {
      type: "ia",
      lead: {
        en: "The structure starts from the questions a manager brings to the product, not from the tables behind it.",
        tr: "Yapı, ürünün arkasındaki tablolardan değil, yöneticinin ürüne getirdiği sorulardan başlıyor.",
      },
    },
    {
      type: "decisions",
      blocks: [
        {
          kind: "decisions",
          items: {
            en: [
              { decision: "Answer first", instead: "showing every metric at once", why: "Views are ordered by the manager's question, so the most important number is the first thing they see." },
              { decision: "Progressive detail", why: "A calm overview stays on screen; depth is one click away for whoever needs it." },
              { decision: "Build data components once", why: "Charts, tables and filters were designed as reusable parts and used across every report." },
            ],
            tr: [
              { decision: "Önce cevap", instead: "tüm metrikleri aynı anda göstermek", why: "Ekranlar yöneticinin sorusuna göre sıralandı; en önemli sayı ilk görülen şey oldu." },
              { decision: "Kademeli detay", why: "Ekranda sakin bir genel bakış kalıyor; ihtiyaç duyan için detay bir tık ötede." },
              { decision: "Veri bileşenlerini bir kez kur", why: "Grafik, tablo ve filtreler yeniden kullanılabilir parçalar olarak tasarlandı ve tüm raporlarda kullanıldı." },
            ],
          },
        },
      ],
    },
    {
      type: "outcomes",
      blocks: [
        {
          kind: "metrics",
          items: [{ label: { en: "Complex data, streamlined interface", tr: "Karmaşık veri, sade arayüz" } }],
        },
      ],
    },
  ],
  tags: { en: ["B2B", "Dashboard", "Data"], tr: ["B2B", "Pano", "Veri"] },
  cover: { field: "#23324a", ink: "#eef1f6", motif: "timeline" },
};
