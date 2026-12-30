/* ============================================================
   Dopinger — archived case study (2026-11-18).
   Taken off the site to keep the work list at five projects.
   Nothing imports this file. To bring it back, add DOPINGER to
   BASE_PROJECTS in lib/work.ts; its image slots are still in
   lib/work-media.ts and the "Dopinger" chip in lib/career.ts
   becomes a link again when written as the slug "dopinger".
   ============================================================ */
import type { L } from "@/lib/i18n/config";
import type { Project } from "@/lib/work";

const same = (s: string): L => ({ en: s, tr: s });
const WEB_MOBILE: L<string[]> = { en: ["Web", "Mobile"], tr: ["Web", "Mobil"] };
const SOLO_TEAM: L = { en: "Solo designer with the development team", tr: "Tek tasarımcı, geliştirme ekibiyle" };

export const DOPINGER: Project = {
  slug: "dopinger",
  title: same("Dopinger"),
  company: "Jengal Software",
  period: same("2024 — 2025"),
  industry: "saas",
  platforms: WEB_MOBILE,
  role: { en: "UI/UX Designer · led solo", tr: "UI/UX Tasarımcı · tek başına" },
  team: SOLO_TEAM,
  summary: {
    en: "One of Jengal Software's two core in-house products. I owned its web and mobile UX/UI end to end, mostly as the only designer.",
    tr: "Jengal Software'in kendi geliştirdiği iki ana üründen biri. Web ve mobil UX/UI'ını çoğunlukla tek tasarımcı olarak uçtan uca yürüttüm.",
  },
  seo: {
    title: { en: "Dopinger — Web & Mobile UX/UI Case Study", tr: "Dopinger — Web ve Mobil UX Vaka Çalışması" },
    description: {
      en: "How I owned Dopinger's web and mobile UX/UI solo at Jengal Software: user flows, IA, prototypes, responsive UI, handoff and design QA.",
      tr: "Jengal Software'de Dopinger'in web ve mobil UX/UI'ını tek başıma nasıl yürüttüm: akışlar, bilgi mimarisi, prototip, arayüz, devir ve tasarım QA.",
    },
  },
  glance: {
    challenge: {
      en: "With a small team, design had to keep pace with development without letting the product drift into inconsistency.",
      tr: "Küçük bir ekipte tasarım, ürünü tutarsızlığa sürüklemeden geliştirmenin hızına yetişmeliydi.",
    },
    approach: {
      en: "Every feature started as a user flow, was proven as a prototype and was checked again in design QA before release.",
      tr: "Her özellik bir kullanıcı akışı olarak başladı, prototiple doğrulandı ve yayından önce tasarım QA'den yeniden geçti.",
    },
    outcome: {
      en: "Web and mobile interfaces owned end to end, from first flow to shipped UI.",
      tr: "Web ve mobil arayüzleri ilk akıştan yayındaki ekranlara kadar uçtan uca üstlendim.",
    },
  },
  sections: [
    {
      type: "role",
      lead: {
        en: "I led the design of Dopinger on my own, covering structure, interaction and final UI on both platforms.",
        tr: "Dopinger'in tasarımını tek başıma yürüttüm; iki platformda da yapıyı, etkileşimi ve son arayüzü üstlendim.",
      },
      blocks: [
        {
          kind: "list",
          style: "chips",
          items: {
            en: ["User flows", "Information architecture", "Wireframes", "Prototypes", "Responsive web & mobile UI", "Handoff", "Design QA"],
            tr: ["Kullanıcı akışları", "Bilgi mimarisi", "Wireframe", "Prototip", "Responsive web ve mobil arayüz", "Geliştiriciye devir", "Tasarım QA"],
          },
        },
      ],
    },
    {
      type: "team",
      lead: {
        en: "I partnered directly with the development team: no hand-off chain, just shared reviews from flow to release.",
        tr: "Geliştirme ekibiyle doğrudan çalıştım: araya başka halka girmeden, akıştan yayına ortak incelemelerle.",
      },
    },
    {
      type: "process",
      blocks: [
        {
          kind: "steps",
          steps: {
            en: [
              { title: "Flow first", body: "Each feature began as a user flow, so scope and edge cases were clear before any screen existed." },
              { title: "Prototype", body: "Interactions were validated in Figma prototypes before they reached development." },
              { title: "Review the build", body: "Shipped screens were compared with the design and fixed before release." },
            ],
            tr: [
              { title: "Önce akış", body: "Her özellik bir kullanıcı akışıyla başladı; kapsam ve uç durumlar ekran çizilmeden netleşti." },
              { title: "Prototiple", body: "Etkileşimler geliştirmeye geçmeden önce Figma prototipleriyle doğrulandı." },
              { title: "Geliştirilen ekranı kontrol et", body: "Geliştirilen ekranlar yayından önce tasarımla karşılaştırılıp düzeltildi." },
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
          items: [
            { label: { en: "Web and mobile owned end to end", tr: "Web ve mobil uçtan uca üstlenildi" } },
            { label: { en: "Led solo, shipped together with development", tr: "Tek başına yürütüldü, geliştirmeyle birlikte yayına alındı" } },
          ],
        },
      ],
    },
  ],
  tags: { en: ["SaaS", "Mobile", "Design QA"], tr: ["SaaS", "Mobil", "Tasarım QA"] },
  cover: { field: "#ff5a1f", ink: "#0a0a0a", motif: "growth" },
};
