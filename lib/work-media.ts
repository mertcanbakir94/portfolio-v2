/* ============================================================
   Visual slots for each case study, by project stage.
   Each slot names the image it is waiting for (`slot`). To show a real
   image: export it to that path under public/ and set `src` on the slot
   to the same path without "public" (e.g. "/work/holacon/flow-organiser.webp").
   Until then the slot renders as a labelled frame in development only —
   production hides empty slots.
   Merged into lib/work.ts by section type (same type → blocks appended).
   ============================================================ */
import type { L } from "@/lib/i18n/config";
import type { Block, Media, MediaFrame, Section, SectionType } from "@/lib/case-study/types";

const t = (en: string, tr: string): L => ({ en, tr });

/** One expected image. `label` is the alt text and the slot caption until the image exists. */
function slot(slug: string, file: string, label: L, ratio: string, frame: MediaFrame = "none"): Media {
  return { alt: label, ratio, frame, placeholder: label, slot: `public/work/${slug}/${file}` };
}

const media = (items: Media[], layout: "full" | "two" | "three" = "full"): Block => ({ kind: "media", items, layout });
const section = (type: SectionType, blocks: Block[]): Section => ({ type, blocks });

const WEB = "16 / 10";
const PHONE = "9 / 19.5";
const BOARD = "16 / 9";
const WIDE = "21 / 9";

const HEALTH = "online-healthcare-platform";
const DOP = "dopinger";
const HOLA = "holacon";
const SIPSAK = "sipsak-kurye";
const WORK = "worktivity";

export const PROJECT_MEDIA: Record<string, Section[]> = {
  [HEALTH]: [
    section("user-research", [
      media(
        [
          slot(HEALTH, "usability-findings.webp", t("Usability test findings board", "Kullanılabilirlik testi bulgu panosu"), BOARD),
          slot(HEALTH, "research-synthesis.webp", t("Research synthesis across the three verticals", "Üç alan için araştırma sentezi"), BOARD),
        ],
        "two",
      ),
    ]),
    section("journey", [media([slot(HEALTH, "patient-journey.webp", t("Patient journey: discover, book, consult", "Hasta yolculuğu: keşif, randevu, görüşme"), WIDE)])]),
    section("flows", [media([slot(HEALTH, "booking-flow.webp", t("Booking flow across doctors, psychologists and dietitians", "Doktor, psikolog ve diyetisyen için randevu akışı"), BOARD)])]),
    section("wireframes", [
      media(
        [
          slot(HEALTH, "wf-discovery.webp", t("Wireframe — specialist discovery", "Wireframe — uzman keşfi"), PHONE, "phone"),
          slot(HEALTH, "wf-booking.webp", t("Wireframe — booking calendar", "Wireframe — randevu takvimi"), PHONE, "phone"),
          slot(HEALTH, "wf-consultation.webp", t("Wireframe — consultation room", "Wireframe — görüşme odası"), PHONE, "phone"),
        ],
        "three",
      ),
    ]),
    section("iterations", [
      {
        kind: "versions",
        items: [
          { label: t("Variant A", "Varyant A"), media: slot(HEALTH, "ab-variant-a.webp", t("A/B test — variant A", "A/B testi — A varyantı"), WEB, "browser") },
          { label: t("Variant B", "Varyant B"), media: slot(HEALTH, "ab-variant-b.webp", t("A/B test — variant B", "A/B testi — B varyantı"), WEB, "browser") },
        ],
      },
    ]),
    section("key-screens", [
      media([slot(HEALTH, "web-specialist-profile.webp", t("Specialist profile and booking — web", "Uzman profili ve randevu — web"), WEB, "browser")]),
      media(
        [
          slot(HEALTH, "mobile-booking.webp", t("Booking — mobile", "Randevu — mobil"), PHONE, "phone"),
          slot(HEALTH, "mobile-consultation.webp", t("Online consultation — mobile", "Online görüşme — mobil"), PHONE, "phone"),
          slot(HEALTH, "mobile-appointments.webp", t("My appointments — mobile", "Randevularım — mobil"), PHONE, "phone"),
        ],
        "three",
      ),
    ]),
    section("visual-design", [media([slot(HEALTH, "design-system.webp", t("Design system — components, tokens and type scale", "Tasarım sistemi — bileşenler, token'lar ve tipografi"), WIDE)])]),
  ],

  [DOP]: [
    section("flows", [media([slot(DOP, "feature-flows.webp", t("Feature user flows", "Özellik kullanıcı akışları"), BOARD)])]),
    section("wireframes", [
      media(
        [
          slot(DOP, "wf-web.webp", t("Wireframe — web", "Wireframe — web"), WEB, "browser"),
          slot(DOP, "wf-mobile.webp", t("Wireframes — mobile", "Wireframe'ler — mobil"), WEB),
        ],
        "two",
      ),
    ]),
    section("prototyping", [media([slot(DOP, "prototype.webp", t("Figma prototype — key interactions", "Figma prototipi — temel etkileşimler"), BOARD, "browser")])]),
    section("key-screens", [
      media([slot(DOP, "web-main.webp", t("Main screen — web", "Ana ekran — web"), WEB, "browser")]),
      media(
        [
          slot(DOP, "mobile-1.webp", t("Mobile screen 1", "Mobil ekran 1"), PHONE, "phone"),
          slot(DOP, "mobile-2.webp", t("Mobile screen 2", "Mobil ekran 2"), PHONE, "phone"),
          slot(DOP, "mobile-3.webp", t("Mobile screen 3", "Mobil ekran 3"), PHONE, "phone"),
        ],
        "three",
      ),
    ]),
    section("iterations", [
      {
        kind: "versions",
        items: [
          { label: t("Design", "Tasarım"), media: slot(DOP, "qa-design.webp", t("Design QA — the design", "Tasarım QA — tasarım"), WEB, "browser") },
          { label: t("Shipped build", "Yayındaki build"), media: slot(DOP, "qa-build.webp", t("Design QA — the shipped build", "Tasarım QA — yayındaki build"), WEB, "browser") },
        ],
      },
    ]),
  ],

  [HOLA]: [
    section("ia", [media([slot(HOLA, "information-architecture.webp", t("Information architecture around the event timeline", "Etkinlik takvimi etrafında bilgi mimarisi"), BOARD)])]),
    section("flows", [
      media(
        [
          slot(HOLA, "flow-organiser.webp", t("Organiser flow", "Organizatör akışı"), BOARD),
          slot(HOLA, "flow-attendee.webp", t("Attendee flow", "Katılımcı akışı"), BOARD),
        ],
        "two",
      ),
    ]),
    section("wireframes", [
      media(
        [
          slot(HOLA, "wf-schedule.webp", t("Wireframe — live schedule", "Wireframe — canlı program"), PHONE, "phone"),
          slot(HOLA, "wf-session.webp", t("Wireframe — session detail", "Wireframe — oturum detayı"), PHONE, "phone"),
          slot(HOLA, "wf-organiser.webp", t("Wireframe — organiser tools", "Wireframe — organizatör araçları"), PHONE, "phone"),
        ],
        "three",
      ),
    ]),
    section("key-screens", [
      media([slot(HOLA, "web-organiser.webp", t("Organiser dashboard — web", "Organizatör paneli — web"), WEB, "browser")]),
      media(
        [
          slot(HOLA, "mobile-schedule.webp", t("Event schedule — mobile", "Etkinlik programı — mobil"), PHONE, "phone"),
          slot(HOLA, "mobile-session.webp", t("Session — mobile", "Oturum — mobil"), PHONE, "phone"),
          slot(HOLA, "mobile-ticket.webp", t("Ticket — mobile", "Bilet — mobil"), PHONE, "phone"),
        ],
        "three",
      ),
    ]),
  ],

  [SIPSAK]: [
    section("flows", [media([slot(SIPSAK, "delivery-states.webp", t("Every parcel state, customer and courier side by side", "Paketin her durumu, müşteri ve kurye yan yana"), WIDE)])]),
    section("wireframes", [
      media(
        [
          slot(SIPSAK, "wf-order.webp", t("Wireframe — order", "Wireframe — sipariş"), PHONE, "phone"),
          slot(SIPSAK, "wf-tracking.webp", t("Wireframe — live tracking", "Wireframe — canlı takip"), PHONE, "phone"),
          slot(SIPSAK, "wf-courier.webp", t("Wireframe — courier task", "Wireframe — kurye görevi"), PHONE, "phone"),
        ],
        "three",
      ),
    ]),
    section("key-screens", [
      media(
        [
          slot(SIPSAK, "customer-order.webp", t("Customer — new order", "Müşteri — yeni sipariş"), PHONE, "phone"),
          slot(SIPSAK, "customer-tracking.webp", t("Customer — live tracking", "Müşteri — canlı takip"), PHONE, "phone"),
          slot(SIPSAK, "courier-task.webp", t("Courier — active task", "Kurye — aktif görev"), PHONE, "phone"),
        ],
        "three",
      ),
    ]),
    section("iterations", [
      media(
        [
          slot(SIPSAK, "edge-delay.webp", t("Edge case — delay", "Uç durum — gecikme"), PHONE, "phone"),
          slot(SIPSAK, "edge-cancel.webp", t("Edge case — cancellation", "Uç durum — iptal"), PHONE, "phone"),
          slot(SIPSAK, "edge-failed.webp", t("Edge case — failed delivery", "Uç durum — başarısız teslimat"), PHONE, "phone"),
        ],
        "three",
      ),
    ]),
  ],

  [WORK]: [
    section("ia", [media([slot(WORK, "information-architecture.webp", t("Views ordered by the manager's questions", "Yöneticinin sorularına göre sıralanmış ekranlar"), BOARD)])]),
    section("wireframes", [
      media(
        [
          slot(WORK, "wf-overview.webp", t("Wireframe — overview", "Wireframe — genel bakış"), WEB, "browser"),
          slot(WORK, "wf-report.webp", t("Wireframe — report detail", "Wireframe — rapor detayı"), WEB, "browser"),
        ],
        "two",
      ),
    ]),
    section("key-screens", [
      media([
        {
          ...slot(WORK, "dashboard.webp", t("Dashboard — answer first, detail on demand", "Pano — önce cevap, istenince detay"), WEB, "browser"),
          annotations: [
            { x: 24, y: 26, label: t("The headline number answers the manager's question", "Ana sayı yöneticinin sorusunu yanıtlıyor") },
            { x: 68, y: 62, label: t("Detail opens one click away", "Detay bir tık ötede açılıyor") },
          ],
        },
      ]),
      media(
        [
          slot(WORK, "report-team.webp", t("Team report", "Ekip raporu"), WEB, "browser"),
          slot(WORK, "report-person.webp", t("Individual report", "Kişi raporu"), WEB, "browser"),
        ],
        "two",
      ),
    ]),
    section("visual-design", [media([slot(WORK, "data-components.webp", t("Reusable data components — charts, tables, filters", "Yeniden kullanılabilir veri bileşenleri — grafik, tablo, filtre"), WIDE)])]),
  ],
};

/** Appends a project's visual sections, merging into existing sections of the same type. */
export function withMedia(slug: string, sections: Section[]): Section[] {
  const extra = PROJECT_MEDIA[slug] ?? [];
  const merged = sections.map((s) => {
    const add = extra.find((e) => e.type === s.type);
    return add ? { ...s, blocks: [...(s.blocks ?? []), ...(add.blocks ?? [])] } : s;
  });
  const fresh = extra.filter((e) => !sections.some((s) => s.type === e.type));
  return [...merged, ...fresh];
}
