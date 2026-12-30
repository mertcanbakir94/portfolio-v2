/* ============================================================
   Section templates of the panel, filled with EXAMPLE content.
   Rendered only at /tr/work/section-templates in development, so
   each template can be seen as the band it becomes on the site.
   The copy is placeholder text about an imaginary booking app and
   the pictures are grey boxes with a label: never copy them into a project. Each sample
   uses the blocks its template adds (lib/cms/section-starters.ts);
   tests/unit/section-templates.test.ts keeps the two in step.
   ============================================================ */
import type { L } from "@/lib/i18n/config";
import type { Block, Media, Section } from "@/lib/case-study/types";
import type { TemplateId } from "@/lib/cms/section-templates";

/** The preview is Turkish only: both languages carry the same words. */
const x = (text: string): L => ({ tr: text, en: text });
const xs = (...items: string[]): L<string[]> => ({ tr: items, en: items });
const xl = <T>(items: T[]): L<T[]> => ({ tr: items, en: items });
/**
 * A neutral grey picture with its label, drawn as an SVG data URL: the preview shows real image boxes
 * (the bands layout draws a side image only when it has a file), and a capture carries them as images.
 */
function examplePicture(label: string, ratio: string): string {
  const [w, h] = ratio.split("/").map((part) => Number(part.trim()) * 100);
  const size = Math.round(Math.min(w, h) / 12);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}"><rect width="${w}" height="${h}" fill="#E4E7EC"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" font-family="Geist, sans-serif" font-size="${size}" fill="#8A93A3">${label}</text></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

const slot = (label: string, ratio: string, frame?: Media["frame"], title?: string): Media => ({
  src: examplePicture(label, ratio),
  alt: x(label),
  ratio,
  fit: "contain",
  placeholder: x(label),
  ...(frame ? { frame } : {}),
  ...(title ? { title: x(title), caption: x("Kısa bir açıklama ekranın neyi gösterdiğini söyler.") } : {}),
});
const PHONE = "9 / 19.5";
const SCREEN = "16 / 10";

/** No example clip ships with the code: the player gets an empty file, so its still and the first step stay on screen. */
const EMPTY_CLIP = "data:video/mp4;base64,";
const clip = (label: string, ratio: string, frame: "mockup" | "none"): Block => ({
  kind: "media",
  layout: "full",
  items: [
    {
      src: examplePicture(label, ratio),
      video: EMPTY_CLIP,
      alt: x(label),
      ratio,
      frame,
      cues: [
        { at: 0, title: x("Gün seçimi"), caption: x("Şerit kaydırılır, dolu günler soluk kalır.") },
        { at: 3, title: x("Saat seçimi"), caption: x("Yalnızca boş saatler gösterilir.") },
        { at: 6, title: x("Onay"), caption: x("Randevu tek dokunuşla kaydedilir.") },
      ],
    },
  ],
});

const LEAD = x("Bölümün ne anlattığını bir ya da iki cümlede söyleyen giriş metni.");

export const SECTION_TEMPLATE_SAMPLES: Readonly<Record<TemplateId, Section>> = {
  /* ---------- one per section type ---------- */
  role: {
    type: "role",
    title: x("Uçtan uca ürün tasarımı."),
    lead: LEAD,
    blocks: [
      { kind: "text", paragraphs: xs("Keşiften teslime kadar tasarım süreci tek elden yürüdü.") },
      { kind: "list", items: xs("Kullanıcı araştırması", "Bilgi mimarisi ve akışlar", "Arayüz ve tasarım sistemi", "Geliştirici teslimi") },
    ],
  },
  team: {
    type: "team",
    title: x("Küçük ekip, kısa döngü."),
    blocks: [
      {
        kind: "cards",
        columns: 3,
        items: xl([
          { title: "Ürün yöneticisi", body: "Öncelikleri ve yol haritasını belirler." },
          { title: "İki geliştirici", body: "iOS ve Android sürümlerini yazar." },
          { title: "Tasarımcı", body: "Araştırma, akış ve arayüz." },
        ]),
      },
    ],
  },
  background: {
    type: "background",
    title: x("Randevu almak hâlâ telefonla."),
    lead: LEAD,
    aside: slot("Mevcut süreç", "4 / 3"),
    blocks: [{ kind: "text", paragraphs: xs("Küçük işletmeler randevuları defterde tutuyor; müşteri boş saati öğrenmek için arıyor.", "Uygulama bu adımı tek ekrana indiriyor.") }],
  },
  problem: {
    type: "problem",
    title: x("Boş saat görünmüyor."),
    blocks: [
      { kind: "text", paragraphs: xs("Müşteri hangi saatin boş olduğunu bilmeden arıyor; işletme gün içinde onlarca çağrıya cevap veriyor.") },
      { kind: "callout", title: x("Problem cümlesi"), body: x("Müşteriler uygun saati görmeden randevu almaya çalışıyor.") },
    ],
  },
  goals: {
    type: "goals",
    title: x("Üç hedef."),
    blocks: [
      {
        kind: "cards",
        numbered: true,
        columns: 3,
        items: xl([
          { title: "Boş saati göster", body: "Takvim herkese açık." },
          { title: "Üç dokunuşta randevu", body: "Saat, hizmet, onay." },
          { title: "Hatırlat", body: "Gelmeyen randevuları azalt." },
        ]),
      },
    ],
  },
  research: {
    type: "research",
    title: x("Dört yöntem."),
    blocks: [
      {
        kind: "cards",
        columns: 2,
        items: xl([
          { title: "Görüşmeler", body: "İşletme sahipleri ve müşterilerle." },
          { title: "Anket", body: "Randevu alışkanlıkları üzerine." },
          { title: "Rakip analizi", body: "Beş benzer uygulama." },
          { title: "Saha gözlemi", body: "Bir gün boyunca resepsiyonda." },
        ]),
      },
    ],
  },
  "user-research": {
    type: "user-research",
    title: x("Asıl sorun bekleme."),
    blocks: [
      { kind: "quote", text: x("Aramak sorun değil; sırada beklemek sorun."), cite: x("Katılımcı, 34") },
      { kind: "list", items: xs("Çoğu randevu akşam alınıyor", "İptaller son dakikada geliyor", "Hatırlatma isteniyor") },
    ],
  },
  competitors: {
    type: "competitors",
    title: x("Benzer uygulamalar."),
    blocks: [
      {
        kind: "table",
        columns: xs("Uygulama", "Takvim", "Hatırlatma"),
        rows: xl([
          ["Uygulama A", "Var", "Yok"],
          ["Uygulama B", "Var", "Var"],
          ["Uygulama C", "Yok", "Var"],
        ]),
      },
    ],
  },
  personas: {
    type: "personas",
    title: x("İki kullanıcı."),
    blocks: [
      {
        kind: "personas",
        items: xl([
          { name: "Ayşe", role: "Kuaför salonu sahibi", quote: "Telefon hiç susmuyor.", goals: ["Takvimi tek yerde görmek"], frustrations: ["Son dakika iptaller"] },
          { name: "Can", role: "Müşteri", quote: "Akşam randevu almak istiyorum.", goals: ["Boş saati hemen görmek"], frustrations: ["Telefonda beklemek"] },
        ]),
      },
    ],
  },
  journey: {
    type: "journey",
    title: x("Randevu yolculuğu."),
    blocks: [
      {
        kind: "journey",
        stages: xl([
          { stage: "Arama", doing: "İşletmeyi bulur", sentiment: "neutral" as const, opportunity: "Haritadan randevu" },
          { stage: "Bekleme", doing: "Telefonda sıra bekler", sentiment: "negative" as const, opportunity: "Çevrim içi takvim" },
          { stage: "Onay", doing: "Saati not alır", sentiment: "neutral" as const, opportunity: "Otomatik onay" },
          { stage: "Ziyaret", doing: "Zamanında gelir", sentiment: "positive" as const },
        ]),
      },
    ],
  },
  process: {
    type: "process",
    title: x("Dört adım."),
    blocks: [
      {
        kind: "steps",
        steps: xl([
          { title: "Keşif", body: "Görüşme ve gözlem." },
          { title: "Tanım", body: "Problem ve hedefler." },
          { title: "Tasarım", body: "Akış ve arayüz." },
          { title: "Test", body: "Prototip ve düzeltmeler." },
        ]),
      },
    ],
  },
  ia: {
    type: "ia",
    title: x("Üç ana bölüm."),
    blocks: [
      {
        kind: "columns",
        items: xl([
          { title: "Keşfet", items: ["Yakındakiler", "Kategoriler"] },
          { title: "Randevularım", items: ["Yaklaşan", "Geçmiş"] },
          { title: "Profil", items: ["Bildirimler", "Ödeme"] },
        ]),
      },
    ],
  },
  flows: {
    type: "flows",
    title: x("Randevu akışı."),
    blocks: [
      { kind: "flow", style: "steps", nodes: xs("Hizmet seç", "Saat seç", "Onayla", "Hatırlatma") },
      { kind: "text", paragraphs: xs("Akış her adımda tek bir karar istiyor.") },
    ],
  },
  wireframes: {
    type: "wireframes",
    title: x("İlk taslaklar."),
    blocks: [{ kind: "media", layout: "three", items: [slot("Taslak · Keşfet", PHONE, "phone"), slot("Taslak · Saat", PHONE, "phone"), slot("Taslak · Onay", PHONE, "phone")] }],
  },
  exploration: {
    type: "exploration",
    title: x("İki yön denendi."),
    blocks: [
      {
        kind: "versions",
        items: [
          { label: x("Liste"), media: slot("Liste görünümü", "4 / 3"), note: x("Hızlı tarama.") },
          { label: x("Takvim"), media: slot("Takvim görünümü", "4 / 3"), note: x("Boş saat bir bakışta.") },
        ],
      },
    ],
  },
  testing: {
    type: "testing",
    title: x("Beş katılımcı, üç görev."),
    blocks: [
      {
        kind: "metrics",
        items: [
          { value: "5", label: x("katılımcı") },
          { value: "3", label: x("görev") },
          { value: "2", label: x("tur") },
        ],
      },
      { kind: "list", items: xs("Saat seçimi ilk denemede bulundu", "Onay ekranı fazla uzun bulundu") },
    ],
  },
  iterations: {
    type: "iterations",
    title: x("Onay ekranı kısaldı."),
    blocks: [
      {
        kind: "versions",
        items: [
          { label: x("Önce"), media: slot("Onay · ilk sürüm", "4 / 3"), note: x("Dört alan.") },
          { label: x("Sonra"), media: slot("Onay · son sürüm", "4 / 3"), note: x("Tek dokunuş.") },
        ],
      },
    ],
  },
  decisions: {
    type: "decisions",
    title: x("Kararlar."),
    blocks: [
      {
        kind: "decisions",
        items: xl([
          { decision: "Takvim ilk ekranda", instead: "Hizmet listesi", why: "Kullanıcı önce boş saati arıyor." },
          { decision: "Üyeliksiz randevu", instead: "Zorunlu kayıt", why: "İlk randevuda engel çıkmasın." },
        ]),
      },
    ],
  },
  solution: {
    type: "solution",
    title: x("Tek ekranda randevu."),
    blocks: [
      { kind: "text", paragraphs: xs("Takvim, hizmet ve onay aynı ekranda.") },
      { kind: "media", layout: "full", items: [slot("Ana ekran", SCREEN, "browser")] },
    ],
  },
  "key-screens": {
    type: "key-screens",
    title: x("Öne çıkan ekranlar."),
    blocks: [{ kind: "media", layout: "three", items: [slot("Keşfet", PHONE, "phone"), slot("Saat seçimi", PHONE, "phone"), slot("Onay", PHONE, "phone")] }],
  },
  "ui-design": {
    type: "ui-design",
    title: x("Arayüz."),
    blocks: [{ kind: "media", layout: "two", items: [slot("İşletme paneli", SCREEN, "browser"), slot("Takvim", SCREEN, "browser")] }],
  },
  "visual-design": {
    type: "visual-design",
    title: x("Renkler."),
    blocks: [
      {
        kind: "swatches",
        items: [
          { name: x("Ana renk"), value: "#14213D" },
          { name: x("Vurgu"), value: "#FF5A1F" },
          { name: x("Zemin"), value: "#F5F7FA" },
        ],
      },
    ],
  },
  prototyping: {
    type: "prototyping",
    title: x("Etkileşimler."),
    blocks: [
      { kind: "media", layout: "two", items: [slot("Saat kaydırma", PHONE, "phone"), slot("Onay animasyonu", PHONE, "phone")] },
      { kind: "text", paragraphs: xs("Prototip, saat seçimini sürükleyerek yapmayı test etti.") },
    ],
  },
  outcomes: {
    type: "outcomes",
    title: x("Sonuçlar."),
    blocks: [
      {
        kind: "metrics",
        items: [
          { value: "3", label: x("dokunuşta randevu") },
          { value: "24", label: x("ekran") },
        ],
      },
    ],
  },
  learnings: {
    type: "learnings",
    title: x("Öğrenimler."),
    blocks: [
      { kind: "list", items: xs("Araştırma erken başlamalı", "Test her turda yapılmalı") },
      { kind: "callout", title: x("Sonraki adım"), body: x("İşletme tarafı için ödeme akışı.") },
    ],
  },

  /* ---------- extra templates: general layouts ---------- */
  "stat-strip": {
    type: "team",
    tag: x("Rakam şeridi"),
    title: x("Bir bakışta proje."),
    blocks: [
      {
        kind: "metrics",
        items: [
          { value: "24", label: x("ekran") },
          { value: "6", label: x("akış") },
          { value: "2", label: x("tema") },
          { value: "40", label: x("bileşen") },
        ],
      },
    ],
  },
  "problem-solution": {
    type: "problem",
    tag: x("Problem ve çözüm"),
    title: x("Telefon yerine takvim."),
    blocks: [
      {
        kind: "columns",
        items: xl([
          { kicker: "Problem", title: "Boş saat görünmüyor", text: "Müşteri arayıp sormak zorunda.", items: ["Uzun bekleme", "Kaçan çağrılar"], tone: "ink" as const },
          { kicker: "Çözüm", title: "Açık takvim", text: "Boş saat herkese açık.", items: ["Üç dokunuşta randevu", "Otomatik hatırlatma"], tone: "brand" as const },
        ]),
      },
    ],
  },
  phases: {
    type: "process",
    tag: x("Fazlar ve teslimler"),
    title: x("Üç faz."),
    blocks: [
      {
        kind: "columns",
        numbered: true,
        items: xl([
          { title: "Keşif", items: ["Görüşme notları", "Persona"] },
          { title: "Tasarım", items: ["Akışlar", "Arayüz"] },
          { title: "Teslim", items: ["Tasarım sistemi", "Prototip"] },
        ]),
      },
    ],
  },
  "single-image": {
    type: "solution",
    tag: x("Tek görsel"),
    blocks: [{ kind: "image", media: { src: examplePicture("Tek görsel", "16 / 9"), alt: x("Tek görsel"), ratio: "16 / 9", fit: "natural" } }],
  },
  "annotated-screen": {
    type: "key-screens",
    tag: x("Açıklamalı ekran"),
    title: x("Saat seçimi."),
    aside: slot("Saat seçimi ekranı", PHONE, "phone"),
    blocks: [
      {
        kind: "columns",
        numbered: true,
        stack: true,
        items: xl([
          { title: "Gün şeridi", text: "Yatay kaydırılan yedi gün." },
          { title: "Boş saatler", text: "Dolu saatler soluk gösterilir." },
          { title: "Tek düğme", text: "Seçimden sonra onay." },
        ]),
      },
    ],
  },
  "feature-story": {
    type: "key-screens",
    tag: x("Özellik anlatımı"),
    title: x("Hatırlatmalar."),
    blocks: [
      { kind: "text", paragraphs: xs("Randevudan bir gün önce ve bir saat önce bildirim gelir.") },
      { kind: "media", layout: "two", items: [slot("Bildirim", PHONE, "phone", "Bir gün önce"), slot("Yeniden planlama", PHONE, "phone", "Tek dokunuşla erteleme")] },
    ],
  },
  "clip-beside": {
    type: "key-screens",
    tag: x("Telefon videosu ve adımlar"),
    title: x("Üç dokunuşla randevu."),
    blocks: [clip("Randevu akışı", "9 / 19.5", "mockup")],
  },
  "clip-above": {
    type: "key-screens",
    tag: x("Geniş video ve adımlar"),
    title: x("Takvimden onaya."),
    blocks: [clip("İşletme paneli", "16 / 9", "none")],
  },
  "theme-compare": {
    type: "ui-design",
    tag: x("Açık ve koyu tema"),
    title: x("İki tema."),
    blocks: [{ kind: "media", layout: "two", items: [slot("Açık tema", SCREEN, "browser", "Açık tema"), slot("Koyu tema", SCREEN, "browser", "Koyu tema")] }],
  },
  foundations: {
    type: "visual-design",
    tag: x("Tasarım temelleri"),
    title: x("Temeller."),
    blocks: [
      {
        kind: "swatches",
        items: [
          { name: x("Ana renk"), value: "#14213D" },
          { name: x("Vurgu"), value: "#FF5A1F" },
          { name: x("Yüzey"), value: "#FFFFFF" },
        ],
      },
      { kind: "list", style: "chips", items: xs("Başlık 32", "Başlık 24", "Metin 16", "Etiket 14") },
      {
        kind: "metrics",
        items: [
          { value: "40", label: x("bileşen") },
          { value: "12", label: x("renk") },
          { value: "8", label: x("yazı stili") },
        ],
      },
    ],
  },
  gallery: {
    type: "ui-design",
    tag: x("Ekran galerisi"),
    title: x("Tüm ekranlar."),
    blocks: [{ kind: "media", layout: "four", items: [slot("Ekran 1", PHONE, "phone"), slot("Ekran 2", PHONE, "phone"), slot("Ekran 3", PHONE, "phone"), slot("Ekran 4", PHONE, "phone")] }],
  },
  "before-after": {
    type: "outcomes",
    tag: x("Önce ve sonra rakamları"),
    title: x("Önce ve sonra."),
    blocks: [
      {
        kind: "table",
        columns: xs("Ölçüt", "Önce", "Sonra"),
        rows: xl([
          ["Randevu adımı", "6", "3"],
          ["Onay ekranındaki alan", "4", "1"],
        ]),
      },
    ],
  },
  testimonial: {
    type: "outcomes",
    tag: x("Paydaş görüşü"),
    title: x("İşletmenin gözünden."),
    blocks: [{ kind: "quote", text: x("Takvim artık kendi kendine doluyor."), cite: x("Salon sahibi") }],
  },
  roadmap: {
    type: "learnings",
    tag: x("Yol haritası"),
    title: x("Sırada ne var."),
    blocks: [
      {
        kind: "columns",
        items: xl([
          { kicker: "Şimdi", title: "", items: ["Ödeme akışı"] },
          { kicker: "Sonra", title: "", items: ["İşletme istatistikleri"] },
          { kicker: "İleride", title: "", items: ["Çoklu şube"] },
        ]),
      },
    ],
  },

  /* ---------- extra templates: UX methods ---------- */
  hmw: {
    type: "goals",
    tag: x("Nasıl yapabiliriz?"),
    title: x("Sorudan fikre."),
    blocks: [
      { kind: "callout", title: x("Problem cümlesi"), body: x("Müşteriler uygun saati görmeden randevu almaya çalışıyor.") },
      { kind: "list", items: xs("Boş saati aramadan nasıl gösterebiliriz?", "İptali nasıl kolaylaştırabiliriz?", "Hatırlatmayı nasıl kişisel yapabiliriz?") },
    ],
  },
  assumptions: {
    type: "goals",
    tag: x("Varsayımlar ve hipotezler"),
    title: x("Sınanan varsayımlar."),
    blocks: [
      {
        kind: "table",
        columns: xs("Varsayım", "Nasıl sınandı", "Sonuç"),
        rows: xl([
          ["Müşteri kayıt olmak istemez", "Prototip testi", "Doğrulandı"],
          ["Akşam randevusu daha çok", "Anket", "Doğrulandı"],
          ["Hatırlatma rahatsız eder", "Görüşme", "Yanlışlandı"],
        ]),
      },
    ],
  },
  survey: {
    type: "user-research",
    tag: x("Anket sonuçları"),
    title: x("Anketten çıkanlar."),
    blocks: [
      {
        kind: "metrics",
        items: [
          { value: "120", label: x("yanıt") },
          { value: "%64", label: x("akşam randevusu") },
          { value: "%41", label: x("son dakika iptal") },
        ],
      },
      { kind: "list", items: xs("Hatırlatma en çok istenen özellik", "Telefonla randevu en az sevilen adım") },
    ],
  },
  interviews: {
    type: "user-research",
    tag: x("Görüşme içgörüleri"),
    title: x("Görüşmelerden üç içgörü."),
    blocks: [
      { kind: "quote", text: x("Boş saati görsem hemen alırım."), cite: x("Katılımcı, 28") },
      {
        kind: "cards",
        columns: 3,
        items: xl([
          { title: "Görünürlük", body: "Boş saat bilinmiyor." },
          { title: "Zaman", body: "Randevu akşam alınıyor." },
          { title: "Güven", body: "Onay mesajı bekleniyor." },
        ]),
      },
    ],
  },
  affinity: {
    type: "research",
    tag: x("Benzeşim haritası"),
    title: x("Notlar üç temada."),
    blocks: [
      {
        kind: "columns",
        chips: true,
        items: xl([
          { title: "Bekleme", items: ["Telefonda sıra", "Geri dönülmüyor", "Mesai saati"] },
          { title: "Unutma", items: ["Hatırlatma yok", "Tarih karışıyor"] },
          { title: "İptal", items: ["Son dakika", "Haber verilmiyor", "Boş kalan saat"] },
        ]),
      },
    ],
  },
  "empathy-map": {
    type: "personas",
    tag: x("Empati haritası"),
    title: x("Müşterinin gözünden."),
    blocks: [
      {
        kind: "columns",
        items: xl([
          { kicker: "Söylüyor", title: "", items: ["“Akşam ararım.”"] },
          { kicker: "Düşünüyor", title: "", items: ["Boş saat kalmış mı?"] },
          { kicker: "Yapıyor", title: "", items: ["Üç kez arıyor"] },
          { kicker: "Hissediyor", title: "", items: ["Belirsizlik"] },
        ]),
      },
    ],
  },
  heuristic: {
    type: "research",
    tag: x("Sezgisel değerlendirme"),
    title: x("Mevcut uygulamada sorunlar."),
    blocks: [
      {
        kind: "table",
        columns: xs("İlke", "Sorun", "Önem"),
        rows: xl([
          ["Sistem durumunun görünürlüğü", "Onay mesajı yok", "Yüksek"],
          ["Hata önleme", "Geçmiş tarih seçilebiliyor", "Orta"],
          ["Tutarlılık", "İki farklı tarih biçimi", "Düşük"],
        ]),
      },
    ],
  },
  "user-stories": {
    type: "flows",
    tag: x("Kullanıcı hikâyeleri"),
    title: x("Hikâyeler."),
    blocks: [
      {
        kind: "cards",
        columns: 2,
        items: xl([
          { title: "Müşteri olarak boş saati görmek istiyorum", body: "Böylece aramadan randevu alabilirim." },
          { title: "İşletme olarak iptali hemen görmek istiyorum", body: "Böylece saati başka birine açabilirim." },
        ]),
      },
    ],
  },
  principles: {
    type: "decisions",
    tag: x("Tasarım ilkeleri"),
    title: x("Dört ilke."),
    blocks: [
      {
        kind: "cards",
        numbered: true,
        columns: 2,
        items: xl([
          { title: "Önce saat", body: "Her ekran boş saati öne çıkarır." },
          { title: "Tek karar", body: "Bir ekranda tek seçim." },
          { title: "Geri alınabilir", body: "Her adım iptal edilebilir." },
          { title: "Sessiz hatırlatma", body: "Bildirim az ve zamanında." },
        ]),
      },
    ],
  },
  moscow: {
    type: "decisions",
    tag: x("Önceliklendirme (MoSCoW)"),
    title: x("İlk sürümün kapsamı."),
    blocks: [
      {
        kind: "columns",
        items: xl([
          { kicker: "Olmazsa olmaz", title: "", items: ["Takvim", "Randevu"] },
          { kicker: "Olmalı", title: "", items: ["Hatırlatma"] },
          { kicker: "Olabilir", title: "", items: ["Favoriler"] },
          { kicker: "Bu sürümde yok", title: "", items: ["Ödeme"] },
        ]),
      },
    ],
  },
  "usability-findings": {
    type: "testing",
    tag: x("Test bulguları"),
    title: x("Testten çıkanlar."),
    blocks: [
      {
        kind: "table",
        columns: xs("Bulgu", "Önem", "Çözüm"),
        rows: xl([
          ["Onay düğmesi görünmüyor", "Yüksek", "Sabit alt düğme"],
          ["Gün şeridi kaydırılmıyor sanılıyor", "Orta", "Yarım görünen gün"],
        ]),
      },
    ],
  },
  "ab-test": {
    type: "testing",
    tag: x("A/B testi"),
    title: x("İki onay ekranı."),
    blocks: [
      {
        kind: "versions",
        items: [
          { label: x("A"), media: slot("Sürüm A", "4 / 3"), note: x("Dört alanlı form.") },
          { label: x("B"), media: slot("Sürüm B", "4 / 3"), note: x("Tek dokunuş.") },
        ],
      },
      {
        kind: "metrics",
        items: [
          { value: "%38", label: x("A · tamamlanan randevu") },
          { value: "%71", label: x("B · tamamlanan randevu") },
        ],
      },
    ],
  },
  accessibility: {
    type: "ui-design",
    tag: x("Erişilebilirlik"),
    title: x("Herkes için."),
    blocks: [
      { kind: "list", items: xs("Metin kontrastı en az 4.5:1", "Dokunma alanları en az 44 px", "Ekran okuyucu etiketleri") },
      {
        kind: "table",
        columns: xs("Ölçüt", "Durum"),
        rows: xl([
          ["Renk kontrastı", "AA"],
          ["Klavye ile gezinme", "Uygun"],
        ]),
      },
    ],
  },
  retro: {
    type: "learnings",
    tag: x("İyi gidenler, gelişecekler"),
    title: x("Geriye bakış."),
    blocks: [
      {
        kind: "columns",
        items: xl([
          { kicker: "İyi gidenler", title: "", items: ["Erken test", "Kısa döngüler"] },
          { kicker: "Gelişecekler", title: "", items: ["Araştırma süresi", "Teslim notları"] },
        ]),
      },
    ],
  },
};
