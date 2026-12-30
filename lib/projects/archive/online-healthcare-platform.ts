/* ============================================================
   Online Healthcare Platform — archived case study (2026-11-22).
   Taken off the site: for now the work list shows Tovivu only, and
   projects return rewritten in Tovivu's case-study format
   (lib/projects/tovivu.ts). Nothing imports this file. To bring it
   back as it is, add ONLINE_HEALTHCARE_PLATFORM to BASE_PROJECTS in lib/work.ts; its
   image slots are still in lib/work-media.ts and its chip in the
   Experience section becomes a link again by itself.
   ============================================================ */
import type { L } from "@/lib/i18n/config";
import type { Project } from "@/lib/work";

const same = (s: string): L => ({ en: s, tr: s });
const WEB_MOBILE: L<string[]> = { en: ["Web", "Mobile"], tr: ["Web", "Mobil"] };

export const ONLINE_HEALTHCARE_PLATFORM: Project = {
  slug: "online-healthcare-platform",
  title: { en: "Online Healthcare Platform", tr: "Online Sağlık Platformu" },
  company: "Elratech Software",
  period: same("2025 — 2026"),
  industry: "healthcare",
  platforms: WEB_MOBILE,
  role: { en: "Product UI/UX Designer · end to end", tr: "Ürün UI/UX Tasarımcısı · uçtan uca" },
  team: { en: "Product and engineering", tr: "Ürün ve mühendislik ekipleri" },
  summary: {
    en: "Patients find, book and meet doctors, psychologists and dietitians online. I designed the whole experience on web and mobile.",
    tr: "Hastaların doktor, psikolog ve diyetisyen bulup randevu aldığı ve online görüştüğü bir sağlık platformu. Deneyimin tamamını web ve mobilde tasarladım.",
  },
  seo: {
    title: { en: "Healthcare Platform UX/UI Case Study", tr: "Sağlık Platformu UX/UI Vaka Çalışması" },
    description: {
      en: "Healthcare UX case study: doctor discovery, appointment booking and online consultation on web and mobile, plus a design system that cut handoff time ~30%.",
      tr: "Sağlık UX vaka çalışması: web ve mobilde uzman keşfi, randevu ve online görüşme akışları; devir süresini ~%30 kısaltan bir tasarım sistemi.",
    },
  },
  glance: {
    challenge: {
      en: "Three specialist verticals with different ways of working had to share one product, without making the patient's path any longer.",
      tr: "Çalışma biçimleri farklı üç uzmanlık alanı, hastanın yolunu uzatmadan tek bir üründe buluşmalıydı.",
    },
    approach: {
      en: "Research and testing on the riskiest steps, flows for discovery, booking and consultation, then one shared design system.",
      tr: "En riskli adımlarda araştırma ve test; keşif, randevu ve görüşme akışları; ardından tek bir ortak tasarım sistemi.",
    },
    outcome: {
      en: "Design-to-development handoff for new screens is ~30% faster with the shared system.",
      tr: "Ortak sistem sayesinde yeni ekranlarda tasarımdan geliştirmeye devir ~%30 daha hızlı.",
    },
  },
  sections: [
    {
      type: "role",
      lead: {
        en: "I owned the platform's UX/UI end to end, from the first research question to responsive final UI in Figma.",
        tr: "Platformun UX/UI'ını ilk araştırma sorusundan Figma'daki responsive son arayüze kadar uçtan uca yürüttüm.",
      },
      blocks: [
        {
          kind: "list",
          style: "chips",
          items: {
            en: ["User research", "Usability testing", "A/B testing", "User flows", "Wireframes & prototypes", "Responsive UI in Figma", "Design system", "Brand identity & marketing assets"],
            tr: ["Kullanıcı araştırması", "Kullanılabilirlik testi", "A/B testi", "Kullanıcı akışları", "Wireframe ve prototip", "Figma'da responsive arayüz", "Tasarım sistemi", "Marka kimliği ve pazarlama görselleri"],
          },
        },
      ],
    },
    {
      type: "team",
      lead: {
        en: "I worked with product and engineering from scoping to handoff, so design decisions were made with build constraints in view.",
        tr: "Kapsam belirlemeden devire kadar ürün ve mühendislik ekipleriyle birlikte çalıştım; tasarım kararları geliştirme kısıtları göz önündeyken alındı.",
      },
    },
    {
      type: "background",
      lead: {
        en: "One platform, three kinds of specialist: doctors, psychologists and dietitians, each running sessions differently.",
        tr: "Tek platform, üç tür uzman: doktorlar, psikologlar ve diyetisyenler; her biri görüşmelerini farklı yürütüyor.",
      },
      blocks: [
        {
          kind: "text",
          paragraphs: {
            en: ["Whoever they need, patients take the same three steps: find the right specialist, book a time and join the consultation. The product has to respect what is different about each vertical while keeping those three steps familiar."],
            tr: ["Hangi uzmana ihtiyaç duyarsa duysun, hasta aynı üç adımı izliyor: doğru uzmanı bulmak, uygun saati seçmek ve görüşmeye katılmak. Ürün, her alanın kendine özgü ihtiyaçlarını karşılarken bu üç adımı tanıdık tutmalı."],
          },
        },
        {
          kind: "flow",
          nodes: { en: ["Discover a specialist", "Book a time", "Join the consultation"], tr: ["Uzmanı keşfet", "Randevu al", "Görüşmeye katıl"] },
        },
      ],
    },
    {
      type: "process",
      blocks: [
        {
          kind: "steps",
          steps: {
            en: [
              { title: "Map three journeys", body: "Separate what every vertical shares from what belongs only to doctors, psychologists or dietitians." },
              { title: "Test the risky steps", body: "Usability and A/B tests on discovery, booking and consultation, where friction costs patients the most." },
              { title: "Systemise", body: "Patterns that kept repeating became a shared component library for web and mobile." },
            ],
            tr: [
              { title: "Üç yolculuğu haritala", body: "Tüm alanların ortak noktalarını yalnızca doktora, psikoloğa ya da diyetisyene özgü olanlardan ayır." },
              { title: "Riskli adımları test et", body: "Hastanın en çok zorlandığı keşif, randevu ve görüşme adımlarında kullanılabilirlik ve A/B testleri." },
              { title: "Sistemleştir", body: "Tekrarlanan kalıplar web ve mobil için ortak bir bileşen kütüphanesine dönüştü." },
            ],
          },
        },
      ],
    },
    {
      type: "visual-design",
      lead: {
        en: "The shared design system is how the work scales: one component library serves all three verticals on web and mobile, built together with product and engineering.",
        tr: "İşi ölçeklenebilir kılan, ortak tasarım sistemi: tek bir bileşen kütüphanesi web ve mobilde üç alana birden hizmet ediyor. Sistemi ürün ve mühendislik ekipleriyle birlikte kurduk.",
      },
    },
    {
      type: "outcomes",
      blocks: [
        {
          kind: "metrics",
          items: [
            { value: "~30%", label: { en: "faster design-to-development handoff for new screens", tr: "yeni ekranlarda daha hızlı tasarım-geliştirme devri" } },
            { value: "3", label: { en: "specialist verticals on one design system", tr: "uzmanlık alanı, tek tasarım sistemi" } },
            { value: "2", label: { en: "platforms designed together: web and mobile", tr: "platform birlikte tasarlandı: web ve mobil" } },
          ],
        },
      ],
    },
  ],
  tags: { en: ["Healthcare", "Design system", "Research"], tr: ["Sağlık", "Tasarım sistemi", "Araştırma"] },
  cover: { field: "#1e3d36", ink: "#e8efe9", motif: "booking" },
};
