/* ============================================================
   Holacon — archived case study (2026-11-22).
   Taken off the site: for now the work list shows Tovivu only, and
   projects return rewritten in Tovivu's case-study format
   (lib/projects/tovivu.ts). Nothing imports this file. To bring it
   back as it is, add HOLACON to BASE_PROJECTS in lib/work.ts; its
   image slots are still in lib/work-media.ts and its chip in the
   Experience section becomes a link again by itself.
   ============================================================ */
import type { L } from "@/lib/i18n/config";
import type { Project } from "@/lib/work";

const same = (s: string): L => ({ en: s, tr: s });
const WEB_MOBILE: L<string[]> = { en: ["Web", "Mobile"], tr: ["Web", "Mobil"] };
const CROSS_TEAM: L = { en: "Cross-functional product team", tr: "Fonksiyonlar arası ürün ekibi" };

export const HOLACON: Project = {
  slug: "holacon",
  title: same("Holacon"),
  company: "Internative Software",
  period: same("2022 — 2023"),
  industry: "saas",
  platforms: WEB_MOBILE,
  role: { en: "UI/UX Designer", tr: "UI/UX Tasarımcı" },
  team: CROSS_TEAM,
  summary: {
    en: "An event platform designed from scratch for organisers and attendees, taken from first flows to final web and mobile UI.",
    tr: "Organizatörler ve katılımcılar için sıfırdan tasarlanan bir etkinlik platformu; ilk akışlardan web ve mobildeki son arayüze.",
  },
  seo: {
    title: { en: "Holacon — Event Platform UX/UI Case Study", tr: "Holacon — Etkinlik Platformu Vaka Çalışması" },
    description: {
      en: "Event platform UX case study: separate organiser and attendee flows, IA built around the event timeline, and final web and mobile UI designed from scratch.",
      tr: "Etkinlik platformu UX vaka çalışması: ayrı organizatör ve katılımcı akışları, etkinlik takvimine göre bilgi mimarisi ve sıfırdan web ve mobil arayüz.",
    },
  },
  glance: {
    challenge: {
      en: "Organisers and attendees share one live schedule, but they come to it with very different jobs to do.",
      tr: "Organizatörler ve katılımcılar aynı canlı programı paylaşıyor, ama ondan bambaşka şeyler bekliyorlar.",
    },
    approach: {
      en: "Separate flows for each role from the first wireframe, with the information architecture built around the event timeline.",
      tr: "İlk wireframe'den itibaren her rol için ayrı akışlar; bilgi mimarisi etkinlik takviminin etrafında kuruldu.",
    },
    outcome: {
      en: "A product designed from a blank page to final web and mobile UI.",
      tr: "Boş sayfadan web ve mobildeki son arayüze kadar tasarlanmış bir ürün.",
    },
  },
  sections: [
    {
      type: "role",
      lead: {
        en: "I designed Holacon from scratch, covering the full lifecycle from flow planning to final visual design.",
        tr: "Holacon'u sıfırdan tasarladım; akış planlamasından son görsel tasarıma kadar tüm süreci üstlendim.",
      },
      blocks: [
        {
          kind: "list",
          style: "chips",
          items: {
            en: ["Organiser & attendee flows", "Information architecture", "Wireframes & prototypes", "Final web & mobile UI"],
            tr: ["Organizatör ve katılımcı akışları", "Bilgi mimarisi", "Wireframe ve prototip", "Son web ve mobil arayüz"],
          },
        },
      ],
    },
    {
      type: "team",
      lead: {
        en: "Worked with a cross-functional team, from early structure through to the final UI developers built from.",
        tr: "İlk yapıdan geliştiricilerin kullandığı son arayüze kadar fonksiyonlar arası bir ekiple çalıştım.",
      },
    },
    {
      type: "process",
      blocks: [
        {
          kind: "steps",
          steps: {
            en: [
              { title: "Separate the roles", body: "Organisers and attendees got distinct flows from the very first wireframe." },
              { title: "Structure around time", body: "The information architecture follows the event timeline, the one thing both roles share." },
              { title: "Finish with developers", body: "Structure turned into final UI in close review with the people building it." },
            ],
            tr: [
              { title: "Rolleri ayır", body: "Organizatör ve katılımcı, daha ilk wireframe'den itibaren ayrı akışlara sahip oldu." },
              { title: "Zamana göre yapılandır", body: "Bilgi mimarisi, iki rolün ortak noktası olan etkinlik takvimi üzerine kuruldu." },
              { title: "Geliştiricilerle tamamla", body: "Yapı, geliştirme ekibiyle yakın çalışılarak son arayüze dönüştü." },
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
          items: [{ label: { en: "Designed from scratch to shipped web and mobile UI", tr: "Sıfırdan başlanıp yayındaki web ve mobil arayüze kadar tasarlandı" } }],
        },
      ],
    },
  ],
  tags: { en: ["Events", "SaaS", "From scratch"], tr: ["Etkinlik", "SaaS", "Sıfırdan"] },
  cover: { field: "#141414", ink: "#f5f5f5", motif: "ticket" },
};
