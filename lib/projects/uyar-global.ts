/* ============================================================
   Uyar Global — corporate website for a supplier of pallets, machines and spare parts
   to pumice block, brick and paving stone manufacturers (freelance redesign).
   Content mirrors the approved Figma drafts (TR 1215:307, EN 1223:300): product-centric, no first person.
   Numbers are counted from the design file.
   Images live under assets/work/uyar-global/.
   ============================================================ */
import type { L } from "@/lib/i18n/config";
import type { Media, Section } from "@/lib/case-study/types";
import type { Project } from "@/lib/work";

const t = (en: string, tr: string): L => ({ en, tr });
/** Names that read the same in both languages. */
const same = (s: string): L => ({ en: s, tr: s });

const DIR = "/work/uyar-global";
/** A phone slot in the drafts: the iPhone mockup, 260 × 536. */
const PHONE_RATIO = "260 / 536";

/* The brand's colours, as named in the site's variables. */
const NAVY = "#0D016B";
const PRIMARY = "#275CFC";

/** A phone of the responsive band: the render (exported on white, for a white band) with its page name and a line under it. */
function phone(file: string, title: L, caption: L, alt: L): Media {
  return { src: `${DIR}/${file}.jpg`, alt, ratio: PHONE_RATIO, frame: "mockup", title, caption };
}

const SECTIONS: Section[] = [
  {
    type: "role",
    lead: t(
      "Uyar Global supplies plastic, framed, metal-footed and GMT fibre pallets, along with production machines and spare parts. The redesign brings these three groups into a simple structure and puts a quote request within reach of every page.",
      "Uyar Global, plastik, çerçeveli, metal ayaklı ve GMT fiber paletlerin yanında üretim makineleri ve yedek parça tedarik ediyor. Yeniden tasarım bu üç grubu sade bir yapıda topluyor ve her sayfadan teklif talebine ulaşılmasını sağlıyor.",
    ),
    blocks: [
      {
        kind: "list",
        style: "chips",
        items: {
          en: ["Competitor analysis", "Sitemap", "User flow", "Wireframe", "Design system", "Responsive UI"],
          tr: ["Rakip analizi", "Site haritası", "Kullanıcı akışı", "Wireframe", "Tasarım sistemi", "Responsive arayüz"],
        },
      },
    ],
  },
  {
    type: "problem",
    tone: "ink",
    tag: t("Goal", "Hedef"),
    title: t("Every flow on the site ends at the quote form.", "Sitedeki her akış teklif formunda bitiyor."),
    lead: t(
      "Buyers don’t purchase on the site. They send sizes and quantities and ask for a quote, so each page explains the product and then points the visitor to the quote step.",
      "Alıcı ürünü siteden satın almıyor, ölçü ve adet bildirip teklif istiyor. Bu yüzden sayfalar ürünü anlatıp ziyaretçiyi teklif adımına yönlendiriyor.",
    ),
    aside: {
      src: `${DIR}/problem-pallets.jpg`,
      alt: t("Stacks of black production pallets in a yard", "Bir sahada üst üste dizilmiş siyah üretim paletleri"),
      ratio: "560 / 520",
    },
    blocks: [
      {
        kind: "columns",
        stack: true,
        items: {
          en: [
            {
              kicker: "Domestic manufacturer",
              title: "A buyer who knows the size wants a quick quote",
              text: "Pallet size, quantity and delivery location are the first fields on the form. The quote comes back the same day.",
              tone: "soft",
            },
            {
              kicker: "Export buyer",
              title: "Looks for language and shipping support",
              text: "The site is also published in English and French. Transit shipping, freight and customs have a page of their own.",
              tone: "soft",
            },
          ],
          tr: [
            {
              kicker: "Yurt içi üretici",
              title: "Ölçüsünü bilen alıcı hızlı teklif istiyor",
              text: "Palet ölçüsü, adet ve teslim yeri formun ilk alanları. Teklif aynı gün dönüyor.",
              tone: "soft",
            },
            {
              kicker: "İhracat alıcısı",
              title: "Dil ve sevkiyat desteği arıyor",
              text: "Site İngilizce ve Fransızca da yayında. Transit sevkiyat, nakliye ve gümrük ayrı bir sayfada anlatılıyor.",
              tone: "soft",
            },
          ],
        },
      },
    ],
  },
  {
    type: "process",
    tone: "surface",
    tag: t("Process", "Süreç"),
    title: t("The project took about a month.", "Proje yaklaşık bir ayda tamamlandı."),
    lead: t(
      "The first week went to the competitor review and information architecture. Once the wireframes were settled, the design system was set up and the desktop and mobile UI were drawn with the same component set.",
      "İlk hafta rakip incelemesi ve bilgi mimarisine ayrıldı. Wireframe netleşince tasarım sistemi kuruldu, masaüstü ve mobil arayüz aynı bileşen setiyle çizildi.",
    ),
    blocks: [
      {
        kind: "timeline",
        units: { en: ["Week 1", "Week 2", "Week 3", "Week 4"], tr: ["Hafta 1", "Hafta 2", "Hafta 3", "Hafta 4"] },
        // phases of half a week: the chart splits each week in two
        bars: [
          { label: t("Competitors", "Rakip incelemesi"), start: 1, span: 0.5 },
          { label: t("Sitemap and IA", "Bilgi mimarisi"), start: 1.5, span: 0.5 },
          { label: t("Wireframe", "Wireframe"), start: 2, span: 1 },
          { label: t("Design system", "Tasarım sistemi"), start: 2.5, span: 1.5 },
          { label: t("Desktop UI", "Masaüstü arayüz"), start: 3, span: 1.5, highlight: true },
          { label: t("Mobile UI and handoff", "Mobil arayüz ve handoff"), start: 4, span: 1 },
        ],
      },
    ],
  },
  {
    type: "research",
    tone: "paper",
    tag: t("Research", "Araştırma"),
    title: t("Fourteen sites from the sector were reviewed, and three decisions went into the design.", "Sektörden 14 site incelendi, üç karar tasarıma taşındı."),
    lead: t(
      "Sites of six Turkish and eight international pallet and machine makers were compared on product grouping, technical information and quote steps.",
      "Altı yerli ve sekiz yurt dışı palet ve makine üreticisinin sitesi, ürün gruplama, teknik bilgi ve teklif adımları açısından karşılaştırıldı.",
    ),
    blocks: [
      {
        kind: "columns",
        items: {
          en: [
            {
              kicker: "Decision 01",
              title: "Products split into three groups",
              text: "Pallets, machines and spare parts each have their own entry point in the menu and on the products page. Pallet models sit side by side in a comparison table.",
            },
            {
              kicker: "Decision 02",
              title: "Technical data in one table",
              text: "Material, size, thickness, load capacity and compatibility appear in the same table, in the same order, on every product page.",
            },
            {
              kicker: "Decision 03",
              title: "A quote is one step from any page",
              text: "“Get a quote” stays fixed in the menu. Product pages add WhatsApp as a second channel, and pages end with a quote band.",
            },
          ],
          tr: [
            {
              kicker: "Karar 01",
              title: "Ürünler üç gruba ayrıldı",
              text: "Paletler, makineler ve yedek parça menüde ve ürünler sayfasında ayrı giriş noktası. Palet modelleri bir karşılaştırma tablosunda yan yana.",
            },
            {
              kicker: "Karar 02",
              title: "Teknik bilgi tek tabloda",
              text: "Malzeme, ölçü, kalınlık, taşıma kapasitesi ve uyumluluk her ürün sayfasında aynı tabloda ve aynı sırada.",
            },
            {
              kicker: "Karar 03",
              title: "Teklif her sayfadan bir adım uzakta",
              text: "“Teklif Al” menüde sabit. Ürün sayfasında WhatsApp ikinci kanal, sayfa sonlarında teklif bandı var.",
            },
          ],
        },
      },
    ],
  },
  {
    type: "ia",
    tone: "surface",
    tag: t("Information architecture", "Bilgi mimarisi"),
    title: t("Visitors arrive by different routes, and all of them meet at the quote form.", "Ziyaretçi farklı yollardan geliyor, hepsi teklif formunda birleşiyor."),
    lead: t(
      "The sitemap splits products into three subcategories: pallets, machines and spare parts. In the flow, the home page, products and product detail all lead to the quote form. Export buyers come in through the English and French pages, visitors in a hurry through the “Get a quote” button in the menu.",
      "Site haritası ürünleri palet, makine ve yedek parça olarak üç alt kategoriye ayırıyor. Akışta ana sayfa, ürünler ve ürün detayı teklif formuna gidiyor. İhracat alıcısı İngilizce ve Fransızca sayfadan, acele eden ziyaretçi menüdeki “Teklif Al” düğmesinden geliyor.",
    ),
    blocks: [
      {
        kind: "columns",
        chips: true,
        items: {
          en: [
            {
              kicker: "Sitemap",
              title: "10 pages under the home page",
              items: ["Corporate / About", "Products", "Production & Quality", "Export", "★ Get a Quote", "References", "Blog", "FAQ", "Contact", "Legal"],
            },
            {
              kicker: "Under Products",
              title: "3 product groups and the product detail",
              items: ["Pallets · 5 types", "Machines", "Spare Parts & Equipment", "Product detail · Container calculator (new module)"],
            },
          ],
          tr: [
            {
              kicker: "Site haritası",
              title: "Anasayfa altında 10 sayfa",
              items: ["Kurumsal / Hakkımızda", "Ürünler", "Üretim & Kalite", "İhracat", "★ Teklif Al", "Referanslar", "Blog", "SSS", "İletişim", "Hukuki"],
            },
            {
              kicker: "Ürünler altında",
              title: "3 ürün grubu ve ürün detayı",
              items: ["Paletler · 5 çeşit", "Makineler", "Yedek Parça ve Ekipman", "Ürün detayı · Konteyner hesaplayıcı (yeni modül)"],
            },
          ],
        },
      },
      {
        kind: "flow",
        label: t("Quote flow · 7 steps", "Teklif akışı · 7 adım"),
        nodes: {
          en: ["Visitor", "Home", "Products", "Product detail", "Quote form", "Confirmation", "Sales team"],
          tr: ["Ziyaretçi", "Anasayfa", "Ürünler", "Ürün detayı", "Teklif formu", "Onay", "Satış ekibi"],
        },
      },
      {
        kind: "cards",
        columns: 3,
        items: {
          en: [
            { title: "Fast path · Home → Quote form", body: "The “Get a quote” button is on every page." },
            { title: "Export buyer · Export page → Quote form", body: "Trust, logistics and process on the EN and FR pages." },
            { title: "Off-site channel · WhatsApp and phone", body: "Instant contact from every page." },
          ],
          tr: [
            { title: "Hızlı yol · Anasayfa → Teklif formu", body: "“Teklif Al” butonu her sayfada." },
            { title: "İhracat alıcısı · İhracat sayfası → Teklif formu", body: "EN ve FR sayfalarda güven, lojistik ve süreç." },
            { title: "Site dışı kanal · WhatsApp ve telefon", body: "Her sayfadan anlık iletişim." },
          ],
        },
      },
    ],
  },
  {
    type: "wireframes",
    tone: "paper",
    tag: t("Wireframe", "Wireframe"),
    title: t("Wireframes were drawn for three breakpoints together.", "Wireframe’ler üç kırılımda birlikte çizildi."),
    lead: t(
      "The home page’s section order and content priority were settled in desktop, tablet and mobile wireframes. The UI was drawn on top of this skeleton.",
      "Ana sayfanın bölüm sırası ve içerik önceliği masaüstü, tablet ve mobil wireframe’lerde netleşti. Arayüz bu iskeletin üstüne çizildi.",
    ),
    blocks: [
      {
        kind: "media",
        layout: "strip",
        items: [
          {
            src: `${DIR}/wireframe-desktop.png`,
            alt: t("Home page wireframe on a desktop", "Ana sayfa wireframe’i, masaüstü"),
            title: t("Desktop · 1440", "Masaüstü · 1440"),
            ratio: "1260 / 1302",
            fit: "natural",
            frame: "none",
            pan: true,
          },
          {
            src: `${DIR}/wireframe-tablet.png`,
            alt: t("Home page wireframe on a tablet", "Ana sayfa wireframe’i, tablet"),
            title: t("Tablet · 768", "Tablet · 768"),
            ratio: "672 / 1302",
            fit: "natural",
            frame: "none",
            pan: true,
          },
          {
            src: `${DIR}/wireframe-mobile.png`,
            alt: t("Home page wireframe on a phone", "Ana sayfa wireframe’i, telefon"),
            title: t("Mobile · 390", "Mobil · 390"),
            ratio: "342 / 1302",
            fit: "natural",
            frame: "none",
            pan: true,
          },
        ],
      },
    ],
  },
  {
    type: "key-screens",
    id: "home",
    tone: "surface",
    tag: t("01 · Home page", "01 · Ana sayfa"),
    title: t("The home page shows the product groups right below the first screen.", "Ana sayfa, ürün gruplarını ilk ekranın hemen altında gösteriyor."),
    lead: t(
      "The hero holds the product family, two actions and a strip of four trust figures. Pallet, machine and spare-part cards follow. Process, quality, transit trade and the quote form complete the page.",
      "Hero’da ürün ailesi, iki eylem ve dört rakamlık güven şeridi var. Altında palet, makine ve yedek parça kartları geliyor. Süreç, kalite, transit ticaret ve teklif formu sayfayı tamamlıyor.",
    ),
    chips: { en: ["Hero", "Product groups", "Quote form"], tr: ["Hero", "Ürün grupları", "Teklif formu"] },
    blocks: [
      {
        kind: "media",
        layout: "two",
        items: [
          {
            src: `${DIR}/home-desktop.jpg`,
            alt: t("The home page in a desktop browser, with the three product group cards", "Masaüstü tarayıcıda ana sayfa ve üç ürün grubu kartı"),
            ratio: "1200 / 923",
            frame: "stage",
            pan: true,
          },
          {
            src: `${DIR}/products-desktop.jpg`,
            alt: t("The products page in a desktop browser", "Masaüstü tarayıcıda ürünler sayfası"),
            ratio: "1582 / 1256",
            frame: "stage",
            pan: true,
          },
          {
            src: `${DIR}/products-phone.webp`,
            alt: t("The products page on a phone", "Telefonda ürünler sayfası"),
            ratio: "536 / 1084",
            frame: "stage",
          },
        ],
      },
    ],
  },
  {
    type: "key-screens",
    id: "calculator",
    tone: "paper",
    tag: t("02 · Calculator module", "02 · Hesaplama modülü"),
    title: t(
      "The container calculator works out how many pallets fit in a container, right on the product page.",
      "Konteyner hesaplayıcı, bir konteynere kaç palet sığdığını ürün sayfasında hesaplıyor.",
    ),
    lead: t(
      "A new module on the site. Enter the pallet size and the unit weight is worked out automatically, with the result updating at once. The result card shows the approximate count and the limiting factor, volume or weight. The values entered prefill the quote form.",
      "Sitenin yeni modülü. Palet ölçüsü girilince birim ağırlık otomatik hesaplanıyor ve sonuç anında güncelleniyor. Sonuç kartı yaklaşık adedi ve belirleyici sınırı, yani hacmi ya da ağırlığı gösteriyor. Girilen değerler teklif formuna ön dolduruluyor.",
    ),
    chips: { en: ["New module", "mm · cm", "Volume and weight limit"], tr: ["Yeni modül", "mm · cm", "Hacim ve ağırlık sınırı"] },
    blocks: [
      {
        kind: "media",
        items: [
          {
            src: `${DIR}/calculator-steps.png`,
            video: `${DIR}/calculator-steps.mp4`,
            alt: t(
              "The container calculator in a browser: three size fields, automatic unit weight and a result of about 930 pallets",
              "Tarayıcıda konteyner hesaplayıcı: üç ölçü alanı, otomatik birim ağırlık ve yaklaşık 930 palet gösteren sonuç kartı",
            ),
            ratio: "16 / 9",
            frame: "none",
            phone: { src: `${DIR}/calculator-steps-phone.png`, video: `${DIR}/calculator-steps-phone.mp4`, ratio: "290 / 588" },
            cues: [
              { at: 0, title: t("Size goes in", "Ölçü girilir"), caption: t("The unit weight is worked out from the size.", "Birim ağırlık ölçüye göre otomatik hesaplanır.") },
              { at: 3.86, title: t("The result shows at once", "Sonuç anında görünür"), caption: t("Change a value and the result recalculates.", "Değer değişince sonuç yeniden hesaplanır.") },
              { at: 10.86, title: t("The quote form opens filled in", "Teklif formu dolu açılır"), caption: t("Size, weight, container and count carry over.", "Ölçü, ağırlık, konteyner ve adet mesaja taşınır.") },
            ],
          },
        ],
      },
    ],
  },
  {
    type: "key-screens",
    id: "responsive",
    tone: "surface",
    tag: t("03 · Responsive", "03 · Responsive"),
    title: t("The opening hero and key sections were laid out separately for mobile.", "Açılış hero’su ve kilit bölümler mobil için ayrıca kuruldu."),
    lead: t(
      "On mobile the figures drop to two columns, product cards and the gallery stack, and the comparison table breaks into one block per model. The calculator moves to a single column too.",
      "Mobilde rakamlar iki sütuna iniyor, ürün kartları ve galeri alt alta diziliyor, karşılaştırma tablosu model başına bloklara bölünüyor. Hesaplayıcı da tek sütuna geçiyor.",
    ),
    blocks: [
      {
        kind: "media",
        layout: "four",
        captions: "above",
        items: [
          phone(
            "phone-home",
            t("Home · hero", "Ana sayfa · hero"),
            t("Headline, two actions and figures on the first screen.", "Başlık, iki eylem ve rakamlar ilk ekranda."),
            t("The home page hero on an iPhone", "Bir iPhone üzerinde ana sayfa hero’su"),
          ),
          phone(
            "phone-detail",
            t("Product detail", "Ürün detay"),
            t("Gallery, title and quote buttons in one column.", "Galeri, başlık ve teklif düğmeleri tek sütunda."),
            t("A product detail page on an iPhone", "Bir iPhone üzerinde ürün detay sayfası"),
          ),
          phone(
            "phone-about",
            t("About", "Kurumsal"),
            t("Headline, story and figures in one column.", "Başlık, hikâye ve rakamlar tek sütunda."),
            t("The about page on an iPhone", "Bir iPhone üzerinde kurumsal sayfa"),
          ),
          phone(
            "phone-contact",
            t("Contact", "İletişim"),
            t("Phone, WhatsApp and the form in one column.", "Telefon, WhatsApp ve form tek sütunda."),
            t("The contact page on an iPhone", "Bir iPhone üzerinde iletişim sayfası"),
          ),
        ],
      },
    ],
  },
  {
    type: "visual-design",
    tone: "paper",
    tag: t("Design system", "Tasarım sistemi"),
    title: t("Colour, spacing and type are bound to variables, and the components use those values.", "Renk, boşluk ve tipografi değişkenlere bağlı, bileşenler bu değerleri kullanıyor."),
    lead: t(
      "There are six variable collections. Semantic colours are defined in light and dark modes, sizes in desktop and mobile modes. The 52 component sets are built on these values.",
      "Altı değişken koleksiyonu var. Semantik renkler açık ve koyu modda, ölçüler masaüstü ve mobil modda tanımlı. 52 bileşen seti bu değerlerle kuruldu.",
    ),
    blocks: [
      {
        kind: "bento",
        cells: [
          {
            type: "image",
            label: t("Brand", "Marka"),
            span: 6,
            media: { src: `${DIR}/bento-brand.png`, alt: t("The white Uyar Global logo on navy", "Lacivert zemin üzerinde beyaz Uyar Global logosu"), ratio: "592 / 360" },
          },
          {
            type: "image",
            label: t("Typography", "Tipografi"),
            span: 6,
            media: {
              src: `${DIR}/bento-type.png`,
              alt: t("The letters Aa set in Urbanist, with its four weights", "Urbanist ile dizilmiş Aa harfleri ve dört ağırlığı"),
              ratio: "592 / 360",
            },
          },
          {
            type: "image",
            label: t("Product card", "Ürün kartı"),
            span: 4,
            media: { src: `${DIR}/bento-card.jpg`, alt: t("A pallet product card with a photo, name and sizes", "Fotoğraf, ad ve ölçülerle bir palet ürün kartı"), ratio: "384 / 400" },
          },
          {
            type: "image",
            label: t("Buttons", "Butonlar"),
            span: 4,
            media: {
              src: `${DIR}/bento-buttons.png`,
              alt: t("Primary, secondary and tertiary buttons in their default and hover states, and a disabled button", "Primary, secondary ve tertiary butonların default ve hover durumları ile disabled buton"),
              ratio: "400 / 400",
            },
          },
          {
            type: "image",
            label: t("Calculator field", "Hesaplama alanı"),
            span: 4,
            media: {
              src: `${DIR}/bento-calculator.png`,
              alt: t("Three size fields, a navy result card showing about 380 pallets, and the field’s four states", "Üç ölçü alanı, yaklaşık 380 palet gösteren lacivert sonuç kartı ve alanın dört durumu"),
              ratio: "384 / 400",
            },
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
    title: t("Eight pages, on desktop and mobile.", "Sekiz sayfa, masaüstü ve mobilde."),
    lead: t(
      "Home, products, product detail, about, production and quality, transit trade, contact and the 404 page were designed at 1440 and 375 pixels wide.",
      "Ana sayfa, ürünler, ürün detayı, kurumsal, üretim ve kalite, transit ticaret, iletişim ve 404 sayfası 1440 ve 375 piksel genişlikte tasarlandı.",
    ),
    blocks: [
      {
        kind: "media",
        items: [
          {
            src: `${DIR}/all-screens.jpg`,
            alt: t("The eight desktop pages side by side on the design canvas", "Tasarım tuvalinde yan yana sekiz masaüstü sayfası"),
            ratio: "2400 / 1150",
            frame: "none",
            pan: true,
          },
        ],
      },
    ],
  },
];

export const UYAR_GLOBAL: Project = {
  slug: "uyar-global",
  title: same("Uyar Global"),
  // shown as the small line on the work card
  company: "Freelance",
  industry: "industrial",
  platforms: { en: ["Desktop", "Mobile web"], tr: ["Masaüstü", "Mobil web"] },
  role: t("Product Designer · freelance", "Ürün Tasarımcısı · serbest"),
  scope: t("Website redesign", "Web sitesi yeniden tasarımı"),
  tools: ["Figma"],
  summary: t(
    "Corporate website for a company that supplies pallets, machines and spare parts to pumice block, brick and paving stone manufacturers.",
    "Bims, briket ve parke taşı üreticilerine palet, makine ve yedek parça sağlayan bir firmanın kurumsal web sitesi.",
  ),
  seo: {
    title: t("Uyar Global — B2B Website UX/UI Case Study", "Uyar Global — B2B Web Sitesi Vaka Çalışması"),
    description: t(
      "B2B website redesign case study for a pallet and machine supplier: sitemap, quote flow, a container calculator and a design system, on desktop and mobile.",
      "Palet ve makine tedarikçisi için B2B web sitesi yeniden tasarımı: site haritası, teklif akışı, konteyner hesaplayıcı ve tasarım sistemi, masaüstü ve mobilde.",
    ),
  },
  glance: {
    challenge: t(
      "Buyers don’t purchase on the site. They send sizes and quantities and ask for a quote.",
      "Alıcı ürünü siteden satın almıyor, ölçü ve adet bildirip teklif istiyor.",
    ),
    approach: t(
      "Three product groups in a simple structure, a quote request one step from every page and a container calculator on the product page.",
      "Üç ürün grubu sade bir yapıda, her sayfadan bir adım uzakta teklif talebi ve ürün sayfasında konteyner hesaplayıcı.",
    ),
    outcome: t(
      "Eight pages on desktop and mobile, 52 component sets, three languages. The site is live.",
      "Masaüstü ve mobilde sekiz sayfa, 52 bileşen seti, üç dil. Site yayında.",
    ),
  },
  layout: "bands",
  // the hero takes the brand's navy, the primary blue marks the industry and the full stop
  theme: { brand: NAVY, brandInk: "#ffffff", accent: PRIMARY, accentInk: "#ffffff" },
  live: { href: "https://uyarglobal.com", label: t("Visit the website", "Siteyi ziyaret edin") },
  stats: [
    { value: "8", label: t("Page templates", "Sayfa şablonu") },
    { value: "16", label: t("Desktop and mobile screens", "Masaüstü ve mobil ekran") },
    { value: "52", label: t("Component sets", "Bileşen seti") },
    { value: "3", label: t("Languages", "Dil") },
  ],
  heroArt: {
    src: `${DIR}/hero-cover.jpg`,
    alt: t("The home page hero in a desktop browser and on an iPhone", "Masaüstü tarayıcıda ve bir iPhone üzerinde ana sayfa hero’su"),
    ratio: "560 / 612",
  },
  overview: {
    statement: t("Three product groups, one quote flow.", "Üç ürün grubu, tek bir teklif akışında toplandı."),
    media: {
      src: `${DIR}/overview-logo.png`,
      alt: t("The Uyar Global logo on a light blue card", "Açık mavi bir kart üzerinde Uyar Global logosu"),
      ratio: "560 / 420",
    },
  },
  sections: SECTIONS,
  tags: { en: ["Industrial B2B", "Website", "Responsive", "Design system"], tr: ["Endüstriyel B2B", "Web sitesi", "Responsive", "Tasarım sistemi"] },
  // the approved cover is drawn in Figma (the site's home page in a flat 16:9 browser frame, the whole hero filling the screen, over the brand's faint dotted map) and shown as an image
  cover: {
    field: NAVY,
    ink: "#ffffff",
    motif: "route",
    subtitle: same("B2B Supplier Website"),
    src: `${DIR}/cover-v6.png`,
    wideSrc: `${DIR}/cover-wide-v6.png`,
    titled: true,
    alt: t(
      "Uyar Global: the website’s home page in a browser window, over a faint dotted world map",
      "Uyar Global: soluk noktalı bir dünya haritası üzerinde, tarayıcı penceresinde sitenin ana sayfası",
    ),
  },
};
