/* ============================================================
   Default case-study template — a fully populated EXAMPLE.
   Rendered only at /<locale>/work/template in development so the
   layout of every section and block can be reviewed. The copy is
   instructional placeholder text, not portfolio content: never
   copy it into lib/work.ts as-is. Guide: docs/case-study-template.md
   ============================================================ */
import type { L } from "@/lib/i18n/config";
import type { Media } from "@/lib/case-study/types";
import type { Project } from "@/lib/work";

const t = (en: string, tr: string): L => ({ en, tr });
const shot = (label: L, ratio = "16 / 10", frame: Media["frame"] = "browser", caption?: L): Media => ({
  alt: label,
  ratio,
  frame,
  placeholder: label,
  caption,
});

export const TEMPLATE_PROJECT: Project = {
  slug: "template",
  title: t("Project title", "Proje adı"),
  company: "Company",
  period: t("2026", "2026"),
  industry: "saas",
  platforms: { en: ["Web", "Mobile"], tr: ["Web", "Mobil"] },
  role: t("Lead product designer", "Kıdemli ürün tasarımcısı"),
  team: t("PM, 4 engineers, 1 researcher", "PM, 4 geliştirici, 1 araştırmacı"),
  summary: t(
    "One sentence: what the product is, who it serves and what you owned.",
    "Tek cümle: ürün nedir, kime hizmet eder ve sizin sahiplendiğiniz kısım ne?",
  ),
  seo: {
    title: t("Template — UX/UI Case Study", "Şablon — UX/UI Vaka Çalışması"),
    description: t("Case-study template preview.", "Vaka çalışması şablonu önizlemesi."),
  },
  note: t(
    "Some screens are recreated with neutral branding because of an NDA.",
    "Gizlilik sözleşmesi nedeniyle bazı ekranlar nötr markayla yeniden çizildi.",
  ),
  glance: {
    challenge: t("The business and user problem in one sentence.", "İş ve kullanıcı problemi tek cümlede."),
    approach: t("What you did about it, in one sentence.", "Bunun için ne yaptığınız, tek cümlede."),
    outcome: t("The result, measured if you can verify it.", "Sonuç; doğrulayabiliyorsanız ölçümüyle."),
  },
  tags: { en: ["Template"], tr: ["Şablon"] },
  cover: { field: "#23324a", ink: "#eef1f6", motif: "timeline" },
  sections: [
    {
      type: "role",
      lead: t("What you personally owned — and what you didn't.", "Kişisel olarak neyi sahiplendiniz, neyi sahiplenmediniz?"),
      blocks: [{ kind: "list", style: "chips", items: { en: ["Research", "Flows", "UI", "Design system"], tr: ["Araştırma", "Akışlar", "Arayüz", "Tasarım sistemi"] } }],
    },
    {
      type: "team",
      lead: t("Who you worked with and how decisions were made.", "Kimlerle çalıştınız, kararlar nasıl alındı?"),
      blocks: [{ kind: "list", style: "bullets", items: { en: ["Weekly reviews with the PM", "Pairing with engineers on edge cases"], tr: ["PM ile haftalık incelemeler", "Uç durumlarda geliştiricilerle birlikte çalışma"] } }],
    },
    {
      type: "background",
      lead: t("The context a reader needs before the problem makes sense.", "Problemin anlaşılması için okuyucunun bilmesi gereken bağlam."),
      blocks: [{ kind: "text", paragraphs: { en: ["Keep it to two short paragraphs. Name the product, the users and the business situation."], tr: ["İki kısa paragrafı geçmeyin. Ürünü, kullanıcıları ve iş durumunu adlandırın."] } }],
    },
    {
      type: "problem",
      title: t("Write the problem as a finding", "Problemi bir bulgu olarak yazın"),
      blocks: [{ kind: "callout", title: t("Problem statement", "Problem tanımı"), body: t("[User] needs [need] because [insight], but today [obstacle].", "[Kullanıcı], [içgörü] nedeniyle [ihtiyaç] duyuyor; ancak bugün [engel] var.") }],
    },
    {
      type: "goals",
      blocks: [{ kind: "cards", numbered: true, items: { en: [{ title: "Business goal", body: "What the company needed." }, { title: "User goal", body: "What users needed." }, { title: "Success metric", body: "How you agreed to measure it." }], tr: [{ title: "İş hedefi", body: "Şirketin neye ihtiyacı vardı?" }, { title: "Kullanıcı hedefi", body: "Kullanıcıların neye ihtiyacı vardı?" }, { title: "Başarı ölçütü", body: "Nasıl ölçmeye karar verdiniz?" }] } }],
    },
    {
      type: "research",
      lead: t("Methods, sample and what you wanted to learn.", "Yöntemler, örneklem ve neyi öğrenmek istediğiniz."),
      blocks: [{ kind: "metrics", items: [{ value: "12", label: t("interviews", "görüşme") }, { value: "3", label: t("rounds of testing", "test turu") }, { value: "40", label: t("survey answers", "anket yanıtı") }] }],
    },
    {
      type: "user-research",
      blocks: [
        { kind: "cards", items: { en: [{ title: "Insight one", body: "What you heard, and why it mattered." }, { title: "Insight two", body: "A pattern across participants." }], tr: [{ title: "Birinci içgörü", body: "Ne duydunuz ve neden önemliydi?" }, { title: "İkinci içgörü", body: "Katılımcılar arasında tekrar eden bir örüntü." }] } },
        { kind: "quote", text: t("A short, real participant quote.", "Kısa ve gerçek bir katılımcı alıntısı."), cite: t("Participant, role", "Katılımcı, rol") },
      ],
    },
    {
      type: "competitors",
      blocks: [{ kind: "table", columns: { en: ["", "Product A", "Product B", "Ours"], tr: ["", "Ürün A", "Ürün B", "Bizim"] }, rows: { en: [["Booking steps", "6", "4", "3"], ["Works offline", "No", "Yes", "Yes"]], tr: [["Randevu adımı", "6", "4", "3"], ["Çevrimdışı çalışır", "Hayır", "Evet", "Evet"]] } }],
    },
    {
      type: "personas",
      blocks: [{ kind: "personas", items: { en: [{ name: "Persona name", role: "Role, context", quote: "What they'd say.", goals: ["Goal one", "Goal two"], frustrations: ["Frustration one"] }, { name: "Second persona", role: "Role, context", goals: ["Goal one"], frustrations: ["Frustration one", "Frustration two"] }], tr: [{ name: "Persona adı", role: "Rol, bağlam", quote: "Söyleyeceği cümle.", goals: ["Birinci hedef", "İkinci hedef"], frustrations: ["Birinci sorun"] }, { name: "İkinci persona", role: "Rol, bağlam", goals: ["Birinci hedef"], frustrations: ["Birinci sorun", "İkinci sorun"] }] } }],
    },
    {
      type: "journey",
      blocks: [{ kind: "journey", stages: { en: [{ stage: "Discover", doing: "Searches for a provider", sentiment: "neutral" }, { stage: "Compare", doing: "Opens several tabs", sentiment: "negative", opportunity: "Side-by-side comparison" }, { stage: "Book", doing: "Picks a time", sentiment: "positive" }], tr: [{ stage: "Keşfet", doing: "Hizmet sağlayıcı arar", sentiment: "neutral" }, { stage: "Karşılaştır", doing: "Birçok sekme açar", sentiment: "negative", opportunity: "Yan yana karşılaştırma" }, { stage: "Randevu", doing: "Saat seçer", sentiment: "positive" }] } }],
    },
    {
      type: "process",
      blocks: [{ kind: "steps", steps: { en: [{ title: "Discover", body: "What you did first." }, { title: "Define", body: "How you framed it." }, { title: "Deliver", body: "How it shipped." }], tr: [{ title: "Keşfet", body: "İlk ne yaptınız?" }, { title: "Tanımla", body: "Nasıl çerçevelediniz?" }, { title: "Teslim et", body: "Nasıl yayına çıktı?" }] } }],
    },
    {
      type: "ia",
      blocks: [{ kind: "media", items: [shot(t("Sitemap / IA diagram", "Site haritası / bilgi mimarisi diyagramı"), "16 / 9", "none", t("Caption: what the structure solves.", "Açıklama: bu yapı neyi çözüyor?"))] }],
    },
    {
      type: "flows",
      blocks: [{ kind: "flow", nodes: { en: ["Entry", "Choose", "Confirm", "Done"], tr: ["Giriş", "Seçim", "Onay", "Tamam"] } }],
    },
    {
      type: "wireframes",
      blocks: [{ kind: "media", layout: "three", items: [shot(t("Wireframe 1", "Wireframe 1"), "9 / 16", "phone"), shot(t("Wireframe 2", "Wireframe 2"), "9 / 16", "phone"), shot(t("Wireframe 3", "Wireframe 3"), "9 / 16", "phone")] }],
    },
    {
      type: "exploration",
      blocks: [{ kind: "media", layout: "two", items: [shot(t("Direction A", "Yön A"), "4 / 3", "none", t("Why it was dropped.", "Neden elendi?")), shot(t("Direction B", "Yön B"), "4 / 3", "none", t("Why it moved forward.", "Neden ilerledi?"))] }],
    },
    {
      type: "testing",
      lead: t("Who you tested with, what failed and what you changed.", "Kiminle test ettiniz, ne başarısız oldu, neyi değiştirdiniz?"),
      blocks: [{ kind: "metrics", items: [{ value: "5/8", label: t("completed the task in round one", "ilk turda görevi tamamladı") }, { value: "8/8", label: t("completed it after changes", "değişikliklerden sonra tamamladı") }] }],
    },
    {
      type: "iterations",
      blocks: [{ kind: "versions", items: [{ label: t("Before", "Önce"), media: shot(t("Version 1", "Versiyon 1"), "4 / 3", "none"), note: t("What was wrong.", "Sorun neydi?") }, { label: t("After", "Sonra"), media: shot(t("Version 2", "Versiyon 2"), "4 / 3", "none"), note: t("What changed and why.", "Ne değişti, neden?") }] }],
    },
    {
      type: "decisions",
      blocks: [{ kind: "decisions", items: { en: [{ decision: "What you chose", instead: "the alternative", why: "The evidence or trade-off behind it." }], tr: [{ decision: "Seçtiğiniz yol", instead: "alternatif", why: "Arkasındaki kanıt ya da ödünleşim." }] } }],
    },
    {
      type: "solution",
      lead: t("The final design in one paragraph, then show it big.", "Son tasarımı tek paragrafta anlatın, sonra büyük gösterin."),
      blocks: [{ kind: "media", items: [shot(t("Hero screen", "Ana ekran"), "16 / 9", "browser")] }],
    },
    {
      type: "key-screens",
      blocks: [{ kind: "media", items: [{ ...shot(t("Annotated key screen", "Açıklamalı ana ekran"), "16 / 10", "browser"), annotations: [{ x: 22, y: 30, label: t("Callout one", "Birinci not") }, { x: 70, y: 58, label: t("Callout two", "İkinci not") }] }] }],
    },
    {
      type: "ui-design",
      blocks: [{ kind: "media", layout: "two", items: [shot(t("Mobile UI", "Mobil arayüz"), "9 / 16", "phone"), shot(t("Mobile UI, state 2", "Mobil arayüz, durum 2"), "9 / 16", "phone")] }],
    },
    {
      type: "visual-design",
      blocks: [{ kind: "media", items: [shot(t("Components, tokens and type scale", "Bileşenler, token'lar ve tipografi ölçeği"), "21 / 9", "none")] }],
    },
    {
      type: "prototyping",
      blocks: [{ kind: "media", items: [shot(t("Prototype recording (export as a looping video or GIF)", "Prototip kaydı (döngülü video ya da GIF)"), "16 / 9", "browser")] }],
    },
    {
      type: "outcomes",
      blocks: [{ kind: "metrics", items: [{ value: "+00%", label: t("A verified, attributable result", "Doğrulanmış ve size atfedilebilir bir sonuç") }, { label: t("Or a qualitative outcome if there is no number", "Sayı yoksa nitel bir sonuç") }] }],
    },
    {
      type: "learnings",
      blocks: [{ kind: "list", style: "bullets", items: { en: ["What you would do differently", "What's next for the product"], tr: ["Neyi farklı yapardınız?", "Ürün için sırada ne var?"] } }],
    },
  ],
};
