/* ============================================================
   Swipix — an iOS app for sorting the photo library one photo at a time.
   Content mirrors the Figma draft (TR 1296:307); the English text is written from it.
   Product-centric, no first person. Numbers are counted from the design file.
   The page covers the app, its design system and the store images.
   Images live under assets/work/swipix/.
   ============================================================ */
import type { L } from "@/lib/i18n/config";
import type { Media, Section } from "@/lib/case-study/types";
import type { Project } from "@/lib/work";

const t = (en: string, tr: string): L => ({ en, tr });
/** Names that read the same in both languages. */
const same = (s: string): L => ({ en: s, tr: s });

const DIR = "/work/swipix";
/** A phone slot in the draft: the iPhone mockup, 260 × 536. */
const PHONE_RATIO = "260 / 536";

/* The app's four colours, as named in its foundations. */
const PRIMARY = "#7B5CFF";
const SECONDARY = "#3CE8B5";
const PRIMARY_SOFT = "#ECE7FF";
const INK = "#0B1220";

const APP_STORE = "https://apps.apple.com/us/app/swipix-photo-organizer/id6754836205";

/**
 * A key screen in the iPhone mockup: the render is exported on white, for a white band.
 * `<file>-full.png` is the same phone, larger, opened when it is clicked.
 */
function keyScreen(file: string, title: L, caption: L, alt: L): Media {
  return { src: `${DIR}/${file}.jpg`, full: `${DIR}/${file}-full.png`, alt, ratio: PHONE_RATIO, frame: "mockup", title, caption };
}

const SECTIONS: Section[] = [
  {
    type: "role",
    lead: t(
      "Swipix shows the photos on an iPhone one at a time and asks a single question for each: keep it or let it go? The design focuses on three things: the decision takes one gesture, deleting can be undone, and the work splits into short daily sessions.",
      "Swipix, iPhone’daki fotoğrafları tek tek gösterip her biri için “kalsın mı, gitsin mi” kararını sorduran bir iOS uygulaması. Tasarımda üç noktaya odaklanıldı: karar tek hareketle verilmeli, silme geri alınabilmeli ve iş kısa günlük oturumlara bölünebilmeli.",
    ),
    blocks: [
      {
        kind: "list",
        style: "chips",
        items: {
          en: ["Research", "User flows", "UI design", "Design system", "Store images", "Social media"],
          tr: ["Araştırma", "Kullanıcı akışları", "UI tasarımı", "Tasarım sistemi", "Mağaza görselleri", "Sosyal medya"],
        },
      },
    ],
  },
  {
    type: "research",
    tone: "surface",
    tag: t("Discovery", "Keşif"),
    title: t("Three findings from the review.", "İncelemeden çıkan üç bulgu."),
    lead: t(
      "The flows of similar sorting apps in the category were reviewed step by step.",
      "Kategorideki benzer ayıklama uygulamalarının akışları adım adım incelendi.",
    ),
    blocks: [
      {
        kind: "columns",
        items: {
          en: [
            {
              kicker: "Finding 01",
              title: "The outcome of a swipe is unclear",
              rows: [
                { label: "In the review", text: "Swiping is an established gesture in the category, but where the card goes only becomes clear once the gesture ends." },
                { label: "In the design", text: "A “Keep” or “Archive” label appears as the card moves. The outcome shows before the finger leaves the screen." },
              ],
            },
            {
              kicker: "Finding 02",
              title: "Deleting feels final",
              rows: [
                { label: "In the review", text: "A photo swiped the wrong way is hard to get back." },
                { label: "In the design", text: "A photo swiped left is not deleted; it goes to the archive first. At the end of the session the archive is reviewed, and photos are deleted or restored." },
              ],
            },
            {
              kicker: "Finding 03",
              title: "Access is asked for without context",
              rows: [
                { label: "In the review", text: "Photo access is requested as soon as the app opens, with no reason given." },
                { label: "In the design", text: "Before the system prompt, a pre-permission screen explains why access is needed. If access is denied, the user is sent to Settings." },
              ],
            },
          ],
          tr: [
            {
              kicker: "Bulgu 01",
              title: "Kaydırmanın sonucu belirsiz",
              rows: [
                { label: "İncelemede", text: "Kaydırma kategoride yerleşik bir hareket, ama kartın hangi sonuca gideceği hareket bitince anlaşılıyor." },
                { label: "Tasarımda", text: "Kart kayarken “Keep” ya da “Archive” etiketi beliriyor. Sonuç, parmak ekrandan kalkmadan görünüyor." },
              ],
            },
            {
              kicker: "Bulgu 02",
              title: "Silmek geri dönülmez hissettiriyor",
              rows: [
                { label: "İncelemede", text: "Yanlış yöne kaydırılan bir fotoğrafı geri almak zor." },
                { label: "Tasarımda", text: "Sola kaydırılan fotoğraf silinmiyor, önce arşive gidiyor. Oturum sonunda arşiv gözden geçirilip fotoğraflar silinir ya da geri yüklenir." },
              ],
            },
            {
              kicker: "Bulgu 03",
              title: "Erişim izni bağlamsız isteniyor",
              rows: [
                { label: "İncelemede", text: "Fotoğraf erişimi uygulama açılır açılmaz, gerekçesiz soruluyor." },
                { label: "Tasarımda", text: "Sistem penceresinden önce, erişimin neden gerektiğini anlatan bir ön izin ekranı var. İzin verilmezse kullanıcı Ayarlar’a yönlendiriliyor." },
              ],
            },
          ],
        },
      },
    ],
  },
  {
    type: "key-screens",
    id: "onboarding",
    tone: "paper",
    tag: t("01 · First launch", "01 · İlk açılış"),
    title: t("Introduction and photo access.", "Tanıtım ve fotoğraf izni."),
    lead: t(
      "Three intro screens explain how swiping works. Photo access is asked for on a screen of its own, with the reason, before the iOS system prompt opens.",
      "Üç tanıtım ekranı kaydırma mantığını anlatıyor. Fotoğraf izni, iOS sistem penceresi açılmadan önce kendi ekranında gerekçesiyle isteniyor.",
    ),
    chips: { en: ["Intro", "Permission", "Settings redirect"], tr: ["Tanıtım", "İzin", "Ayarlara yönlendirme"] },
    aside: {
      src: `${DIR}/onboarding.png`,
      alt: t("Three phones: two intro screens and the photo access screen", "Üç telefon: iki tanıtım ekranı ve fotoğraf izni ekranı"),
      ratio: "560 / 363",
      fit: "contain",
    },
  },
  {
    type: "key-screens",
    id: "swipe",
    tone: "surface",
    tag: t("02 · Swiping", "02 · Kaydırma"),
    title: t("One photo, one decision.", "Bir fotoğraf, bir karar."),
    lead: t(
      "Swiping right keeps the photo, swiping left archives it, and swiping down leaves the decision for later. The daily free swipes are shown at the top of the screen.",
      "Sağa kaydırmak fotoğrafı saklıyor, sola kaydırmak arşivliyor, aşağı kaydırmak kararı sonraya bırakıyor. Günlük ücretsiz kaydırma hakkı ekranın üstünde görünüyor.",
    ),
    blocks: [
      {
        // one clip in place of four stills: its moments are listed as steps that open in time with it
        kind: "media",
        items: [
          {
            src: `${DIR}/swipe-steps-5.png`,
            video: `${DIR}/swipe-steps-5.mp4`,
            alt: t(
              "The swipe screen: one photo is kept, another is archived, then the summary screen opens with confetti",
              "Kaydırma ekranı: bir fotoğraf saklanıyor, biri arşivleniyor, sonra konfetiyle özet ekranı açılıyor",
            ),
            ratio: PHONE_RATIO,
            frame: "mockup",
            cues: [
              { at: 0, title: t("One photo at a time", "Tek seferde tek fotoğraf"), caption: t("You focus on a single photo.", "Tek bir fotoğrafa odaklanılıyor.") },
              { at: 1.85, title: t("Swipe right to keep", "Sağa kaydır, sakla"), caption: t("Green shows the photo will be kept.", "Yeşil renk, fotoğrafın saklanacağını gösteriyor.") },
              { at: 4, title: t("Swipe left to archive", "Sola kaydır, arşivle"), caption: t("It isn’t deleted yet, it goes to the archive first.", "Fotoğraf hemen silinmiyor, önce arşive gidiyor.") },
              { at: 6.25, title: t("Session complete", "Oturum tamamlandı"), caption: t("The last decision ends with a short celebration.", "Son karardan sonra kısa bir kutlama ekranı çıkıyor.") },
            ],
          },
        ],
      },
    ],
  },
  {
    type: "key-screens",
    id: "archive",
    tone: "paper",
    tag: t("03 · Archive", "03 · Arşiv"),
    title: t("Deleting takes two steps.", "Silme iki adımda."),
    lead: t(
      "Archived photos are not deleted right away. At the end of the session the archive opens; photos are selected one by one or in bulk, then deleted or restored. Deleted photos also go to the iOS Recently Deleted album and can be recovered for 30 days.",
      "Arşivlenen fotoğraflar hemen silinmiyor. Oturum sonunda arşiv açılıyor; fotoğraflar tek tek ya da toplu seçilip siliniyor veya geri yükleniyor. Silinenler de iOS’un Son Silinenler klasörüne gidiyor ve 30 gün içinde geri alınabiliyor.",
    ),
    chips: { en: ["Archive", "Bulk select", "Restore"], tr: ["Arşiv", "Toplu seçim", "Geri yükleme"] },
    aside: {
      src: `${DIR}/archive.png`,
      alt: t("Two phones: the archive and the archive with photos selected", "İki telefon: arşiv ve fotoğrafları seçilmiş arşiv"),
      ratio: "576 / 600",
      fit: "contain",
    },
  },
  {
    type: "key-screens",
    id: "screens",
    tone: "surface",
    tag: t("Selected screens", "Öne çıkan ekranlar"),
    title: t("Six screens from the app.", "Uygulamadan altı ekran."),
    lead: t("Click a screen to enlarge it.", "Büyütmek için ekrana tıklayın."),
    blocks: [
      {
        kind: "media",
        layout: "three",
        captions: "above",
        items: [
          keyScreen(
            "key-1",
            t("Scan", "Tarama"),
            t("The library is scanned year by year.", "Kitaplık yıllara göre taranıyor."),
            t("The library scan screen on an iPhone", "Bir iPhone üzerinde kitaplık tarama ekranı"),
          ),
          keyScreen(
            "key-2",
            t("Library summary", "Kitaplık özeti"),
            t("How the photos spread across the years, in a chart.", "Fotoğrafların yıllara dağılımı grafikte."),
            t("The library summary with a chart on an iPhone", "Bir iPhone üzerinde grafikli kitaplık özeti"),
          ),
          keyScreen(
            "key-3",
            t("Ready", "Hazır"),
            t("How many photos are ready to sort.", "Düzenlenmeye hazır fotoğraf sayısı."),
            t("The ready screen on an iPhone", "Bir iPhone üzerinde hazır ekranı"),
          ),
          keyScreen(
            "key-4",
            t("Daily streak", "Günlük seri"),
            t("A short session each day grows the streak.", "Her gün kısa bir oturumla seri büyüyor."),
            t("The daily streak screen on an iPhone", "Bir iPhone üzerinde günlük seri ekranı"),
          ),
          keyScreen(
            "key-5",
            t("Swipe limit", "Kaydırma hakkı"),
            t("When the daily free swipes run out.", "Günlük ücretsiz hak bittiğinde."),
            t("The screen shown when the free swipes run out, on an iPhone", "Bir iPhone üzerinde ücretsiz hak bittiğinde açılan ekran"),
          ),
          keyScreen(
            "key-6",
            t("Subscription", "Abonelik"),
            t("Plans and unlimited swipes.", "Planlar ve sınırsız kaydırma."),
            t("The subscription screen on an iPhone", "Bir iPhone üzerinde abonelik ekranı"),
          ),
        ],
      },
    ],
  },
  {
    type: "visual-design",
    tone: "paper",
    tag: t("Design system", "Tasarım sistemi"),
    title: t("A shared component library.", "Ortak bir bileşen kütüphanesi."),
    lead: t(
      "The interface is built on the Satoshi typeface. Purple is the main action colour; mint green is the secondary colour, used in status indicators. 84 colour styles, 16 text styles and 90 components live in the same Figma file.",
      "Arayüz Satoshi yazı ailesiyle kuruldu. Mor ana aksiyon rengi; nane yeşili ikincil renk olarak durum göstergelerinde kullanılıyor. 84 renk stili, 16 yazı stili ve 90 bileşen aynı Figma dosyasında.",
    ),
    blocks: [
      {
        kind: "bento",
        // two columns, as in the draft: logo and components on the left; colours, type and store images on the right
        cells: [
          {
            type: "stack",
            label: t("Logo and components", "Logo ve bileşenler"),
            span: 6,
            cells: [
              {
                type: "image",
                label: t("Logo", "Logo"),
                span: 6,
                media: { src: `${DIR}/bento-logo.png`, alt: t("The Swipix logo on a dark ground", "Koyu zemin üzerinde Swipix logosu"), ratio: "592 / 424" },
              },
              {
                type: "image",
                label: t("Components", "Bileşenler"),
                span: 6,
                media: {
                  src: `${DIR}/bento-components.png`,
                  alt: t("Interface components of the app on a dark ground", "Koyu zemin üzerinde uygulamanın arayüz bileşenleri"),
                  ratio: "592 / 424",
                },
              },
            ],
          },
          {
            type: "stack",
            label: t("Colour, type and store images", "Renk, tipografi ve mağaza görselleri"),
            span: 6,
            cells: [
              {
                type: "colours",
                label: t("Colour", "Renk"),
                span: 6,
                swatches: [
                  { name: same("Primary"), value: PRIMARY },
                  { name: same("Secondary"), value: SECONDARY },
                  { name: same("Primary soft"), value: PRIMARY_SOFT },
                  { name: same("Ink"), value: INK },
                ],
              },
              {
                type: "image",
                label: t("Typography", "Tipografi"),
                span: 6,
                media: { src: `${DIR}/bento-type.png`, alt: t("The Satoshi typeface on purple", "Mor zemin üzerinde Satoshi yazı ailesi"), ratio: "592 / 204" },
              },
              {
                type: "image",
                label: t("Store images", "Mağaza görselleri"),
                span: 6,
                media: {
                  src: `${DIR}/bento-store.png`,
                  alt: t(
                    "Three App Store screenshots: the home screen, keeping a photo and archiving a photo",
                    "Üç App Store görseli: anasayfa, fotoğraf saklama ve fotoğraf arşivleme",
                  ),
                  ratio: "592 / 424",
                },
              },
            ],
          },
        ],
      },
    ],
  },
  {
    type: "solution",
    id: "all-screens",
    tone: "surface",
    tag: t("All screens", "Tüm ekranlar"),
    title: t("47 screens, 9 flows.", "47 ekran, 9 akış."),
    lead: t(
      "Every flow from the intro to the subscription. The app is published in English and Turkish, and the store images were made for both languages.",
      "Tanıtımdan aboneliğe kadar bütün akışlar. Uygulama İngilizce ve Türkçe yayında; mağaza görselleri iki dil için hazırlandı.",
    ),
    blocks: [
      {
        kind: "media",
        items: [
          {
            src: `${DIR}/canvas.jpg`,
            alt: t("The app’s screens side by side on the design canvas", "Tasarım tuvalinde yan yana uygulama ekranları"),
            ratio: "3600 / 1725",
            frame: "none",
            pan: true,
          },
        ],
      },
    ],
  },
];

export const SWIPIX: Project = {
  slug: "swipix",
  title: same("Swipix"),
  // shown as the small line on the work card
  company: "iOS app",
  industry: "photo",
  platforms: { en: ["iOS", "App Store"], tr: ["iOS", "App Store"] },
  role: t("Product Designer", "Ürün Tasarımcısı"),
  scope: t("Mobile app, design system, store images", "Mobil uygulama, tasarım sistemi, mağaza görselleri"),
  tools: ["Figma"],
  summary: t(
    "An app for sorting the iPhone photo library. Photos come one at a time as cards: swipe right to keep, swipe left to send to the archive.",
    "iPhone fotoğraf kitaplığını ayıklamak için bir uygulama. Fotoğraflar tek tek kart olarak geliyor: sağa kaydırılan kalıyor, sola kaydırılan arşive gidiyor.",
  ),
  seo: {
    title: t("Swipix — Photo Organizer App UX Case Study", "Swipix — Fotoğraf Uygulaması Vaka Çalışması"),
    description: t(
      "UX/UI case study of an iOS photo organizer: swipe to keep or archive, two-step deleting, a pre-permission screen and a design system of 90 components.",
      "iOS fotoğraf düzenleme uygulaması UX/UI vaka çalışması: kaydırarak saklama ya da arşivleme, iki adımlı silme, ön izin ekranı ve 90 bileşenli tasarım sistemi.",
    ),
  },
  glance: {
    challenge: t(
      "A crowded photo library has to be sorted photo by photo, and deleting feels final.",
      "Kalabalık bir kitaplığın fotoğraf fotoğraf ayıklanması gerekiyor ve silmek geri dönülmez hissettiriyor.",
    ),
    approach: t(
      "One gesture per decision, an archive before deleting and short daily sessions.",
      "Her karar tek hareketle, silmeden önce arşiv ve kısa günlük oturumlar.",
    ),
    outcome: t(
      "47 screens in 9 flows, 90 components, two languages. The app is live on the App Store.",
      "9 akışta 47 ekran, 90 bileşen, iki dil. Uygulama App Store’da yayında.",
    ),
  },
  layout: "bands",
  // the hero takes the app's ink, mint marks the industry and the full stop, and the purple action colour is the live link's button
  theme: { brand: INK, brandInk: "#ffffff", accent: SECONDARY, accentInk: "#0a0a0a", primary: PRIMARY, primaryInk: "#ffffff" },
  live: { href: APP_STORE, label: t("View on the App Store", "App Store’da görüntüleyin") },
  stats: [
    { value: "47", label: t("screens", "ekran") },
    { value: "90", label: t("components", "bileşen") },
    { value: "9", label: t("flows", "akış") },
    { value: "2", label: t("languages · English, Turkish", "dil · İngilizce, Türkçe") },
  ],
  heroArt: {
    src: `${DIR}/hero-cover.png`,
    alt: t("Two iPhones: the home screen in front, the swipe screen behind it", "İki iPhone: önde anasayfa, arkasında kaydırma ekranı"),
    ratio: "560 / 612",
  },
  overview: {
    statement: t("Sorting a crowded library, photo by photo.", "Kalabalık bir kitaplığı fotoğraf fotoğraf ayıklamak."),
    media: {
      src: `${DIR}/overview-logo.png`,
      alt: t("The Swipix logo on a light card", "Açık renk bir kart üzerinde Swipix logosu"),
      ratio: "576 / 420",
    },
  },
  sections: SECTIONS,
  tags: { en: ["Photo management", "iOS", "Mobile", "Design system"], tr: ["Fotoğraf yönetimi", "iOS", "Mobil", "Tasarım sistemi"] },
  // the cover is drawn in Figma (the app's home screen in a flat phone frame, over a faint photo library grid) and shown as an image
  cover: {
    field: PRIMARY,
    ink: "#ffffff",
    motif: "orbit",
    subtitle: same("Photo Organizer App"),
    src: `${DIR}/cover-v5.png`,
    wideSrc: `${DIR}/cover-wide-v5.png`,
    titled: true,
    alt: t(
      "Swipix: the app’s home screen on a phone, over a faint photo grid",
      "Swipix: soluk bir fotoğraf ızgarası üzerinde, telefonda uygulamanın ana ekranı",
    ),
  },
};
