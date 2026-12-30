/* ============================================================
   Şipşak Kurye — archived case study (2026-11-22).
   Taken off the site: for now the work list shows Tovivu only, and
   projects return rewritten in Tovivu's case-study format
   (lib/projects/tovivu.ts). Nothing imports this file. To bring it
   back as it is, add SIPSAK_KURYE to BASE_PROJECTS in lib/work.ts; its
   image slots are still in lib/work-media.ts and its chip in the
   Experience section becomes a link again by itself.
   ============================================================ */
import type { L } from "@/lib/i18n/config";
import type { Project } from "@/lib/work";

const same = (s: string): L => ({ en: s, tr: s });
const CROSS_TEAM: L = { en: "Cross-functional product team", tr: "Fonksiyonlar arası ürün ekibi" };

export const SIPSAK_KURYE: Project = {
  slug: "sipsak-kurye",
  title: same("Şipşak Kurye"),
  company: "Internative Software",
  period: same("2022 — 2023"),
  industry: "logistics",
  platforms: { en: ["Mobile", "Web"], tr: ["Mobil", "Web"] },
  role: { en: "UI/UX Designer", tr: "UI/UX Tasarımcı" },
  team: CROSS_TEAM,
  summary: {
    en: "On-demand courier delivery: ordering and live tracking for customers, and a task flow for couriers on the road.",
    tr: "Anlık kurye teslimatı: müşteri için sipariş ve canlı takip, yoldaki kurye için görev akışı.",
  },
  seo: {
    title: { en: "Şipşak Kurye — Courier App UX/UI Case Study", tr: "Şipşak Kurye — Kurye Uygulaması UX Tasarımı" },
    description: {
      en: "Logistics UX case study: on-demand courier ordering, live tracking and courier task flows, designed for quick glances and the edge cases of delivery.",
      tr: "Lojistik UX vaka çalışması: anlık kurye siparişi, canlı takip ve kurye görev akışları; tek bakışta okunan ekranlar ve teslimatın uç durumları için tasarlandı.",
    },
  },
  glance: {
    challenge: {
      en: "Two clocks run at once: the customer waiting for a parcel and the courier on the road delivering it.",
      tr: "Aynı anda iki saat işliyor: paketini bekleyen müşteri ve onu teslim etmek için yolda olan kurye.",
    },
    approach: {
      en: "Follow the parcel through every state, keep screens readable at a glance and design for delays and failures up front.",
      tr: "Paketi her durumunda izle, ekranları tek bakışta okunur tut, gecikme ve hataları baştan tasarla.",
    },
    outcome: {
      en: "Customer and courier sides designed end to end, including the moments when delivery goes wrong.",
      tr: "Müşteri ve kurye tarafı, teslimatın ters gittiği anlar dahil uçtan uca tasarlandı.",
    },
  },
  sections: [
    {
      type: "role",
      lead: {
        en: "I designed both sides of the service: what the customer sees and what the courier works with.",
        tr: "Hizmetin iki tarafını da tasarladım: müşterinin gördüğü ve kuryenin çalıştığı ekranlar.",
      },
      blocks: [
        {
          kind: "list",
          style: "chips",
          items: {
            en: ["Ordering & tracking flows", "Courier task flows", "Delay & failure states", "Mobile-first UI"],
            tr: ["Sipariş ve takip akışları", "Kurye görev akışları", "Gecikme ve hata durumları", "Mobil öncelikli arayüz"],
          },
        },
      ],
    },
    {
      type: "flows",
      lead: {
        en: "Every screen maps to a state of the parcel, so customer and courier always look at the same truth.",
        tr: "Her ekran paketin bir durumuna karşılık geliyor; böylece müşteri ve kurye her an aynı bilgiyi görüyor.",
      },
      blocks: [
        {
          kind: "flow",
          nodes: { en: ["Request", "Courier assigned", "Picked up", "On the way", "Delivered"], tr: ["Talep", "Kurye atandı", "Teslim alındı", "Yolda", "Teslim edildi"] },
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
              { title: "Follow the parcel", body: "Every state from request to drop-off became a screen state, not an afterthought." },
              { title: "Readable at a glance", body: "Couriers read screens in seconds, on the move, so hierarchy beat density." },
              { title: "Cover the edges", body: "Delays, cancellations and failed deliveries were designed as real flows." },
            ],
            tr: [
              { title: "Paketi izle", body: "Talepten teslimata her aşama, sonradan eklenen bir ayrıntı değil, baştan tasarlanmış bir ekran durumu oldu." },
              { title: "Tek bakışta okunur", body: "Kuryeler ekranı hareket halindeyken saniyeler içinde okuyor; bu yüzden yoğun bilgi yerine net bir hiyerarşi tercih edildi." },
              { title: "Uç durumları kapsa", body: "Gecikme, iptal ve başarısız teslimatlar gerçek akışlar olarak tasarlandı." },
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
          items: [{ label: { en: "Customer and courier sides designed end to end", tr: "Müşteri ve kurye tarafı uçtan uca tasarlandı" } }],
        },
      ],
    },
  ],
  tags: { en: ["Logistics", "On-demand", "Mobile"], tr: ["Lojistik", "Anlık teslimat", "Mobil"] },
  cover: { field: "#bdbab0", ink: "#0a0a0a", motif: "route" },
};
