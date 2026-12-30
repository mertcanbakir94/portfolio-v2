/* ============================================================
   CareGarden — appointment platform for hair and beauty salons (a start-up by a team of three).
   Content mirrors the approved Figma drafts (TR 995:309, EN 1006:300): product-centric, no first person.
   Numbers are counted from the working files.
   Images live under assets/work/caregarden/.
   ============================================================ */
import type { L } from "@/lib/i18n/config";
import type { Media, Section } from "@/lib/case-study/types";
import type { Project } from "@/lib/work";
import { SITE } from "@/lib/site";

const t = (en: string, tr: string): L => ({ en, tr });
/** Product and token names that read the same in both languages. */
const same = (s: string): L => ({ en: s, tr: s });

const DIR = "/work/caregarden";
/** A phone slot in the drafts: the iPhone mockup, 260 × 536. */
const PHONE_RATIO = "260 / 536";
const PORTRAIT_RATIO = "120 / 144";

/* The brand's four colours, as named in the app's foundations. */
const PRIMARY = "#6172F3";
const SECONDARY = "#15B79E";
const PRIMARY_SOFT = "#E0EAFF";
const INK = "#121926";

const BETUL_PORTRAIT: Media = { src: `${DIR}/portrait-betul.jpg`, alt: t("Portrait of a woman in a white shirt", "Beyaz gömlekli bir kadının portresi"), ratio: PORTRAIT_RATIO };
const SERKAN_PORTRAIT: Media = { src: `${DIR}/portrait-serkan.jpg`, alt: t("Portrait of a bearded man in a white shirt", "Beyaz gömlekli, sakallı bir adamın portresi"), ratio: PORTRAIT_RATIO };

/** One step of the booking flow: the phone render on a transparent ground, with its step name and a line under it. */
function bookingStep(file: string, title: L, caption: L, alt: L): Media {
  return { src: `${DIR}/${file}.png`, alt, ratio: PHONE_RATIO, frame: "mockup", title, caption };
}

/**
 * A key screen in the iPhone mockup: the render is exported on white, for a white band.
 * `<file>-full.png` is the same phone, larger and on a transparent ground, opened when it is clicked.
 */
function keyScreen(file: string, title: L, caption: L, alt: L): Media {
  return { src: `${DIR}/${file}.jpg`, full: `${DIR}/${file}-full.png`, alt, ratio: PHONE_RATIO, frame: "mockup", title, caption };
}

const SECTIONS: Section[] = [
  {
    type: "role",
    lead: t(
      "CareGarden is a start-up by a team of three. Customers find a salon and book an appointment, and businesses manage their calendar and clients in the same system. The project was selected for the BTM (Bilgiyi Ticarileştirme Merkezi) Camp programme.",
      "CareGarden, üç kişilik bir ekibin girişimi. Müşteri salonu bulup randevusunu alıyor, işletme de takvimini ve müşterilerini aynı sistemden yönetiyor. Proje, BTM (Bilgiyi Ticarileştirme Merkezi) Kamp programına seçildi.",
    ),
    blocks: [
      {
        kind: "list",
        style: "chips",
        items: {
          en: ["Research", "Benchmark", "Brand identity", "User flows", "UI design", "Design system"],
          tr: ["Araştırma", "Benchmark", "Marka kimliği", "Kullanıcı akışları", "UI tasarımı", "Tasarım sistemi"],
        },
      },
    ],
  },
  {
    type: "problem",
    tone: "ink",
    tag: t("Problem", "Problem"),
    title: t("Booking is messy on both sides.", "Randevu, iki taraf için de dağınık."),
    lead: t(
      "The problems on both sides come from the same place: appointments are booked by phone.",
      "Müşterinin de işletmenin de sorunu aynı yerden çıkıyor: randevu telefonla alınıyor.",
    ),
    aside: {
      src: `${DIR}/problem-salon.jpg`,
      alt: t("A hairdresser blow-drying a client’s hair in a bright salon", "Aydınlık bir salonda müşterisinin saçını kurutan bir kuaför"),
      ratio: "560 / 520",
    },
    blocks: [
      {
        kind: "columns",
        stack: true,
        items: {
          en: [
            { kicker: "Customer", title: "Booking means making a call", text: "Lost time, hard-to-reach salons, no reliable reviews or ratings.", tone: "soft" },
            { kicker: "Business", title: "The calendar runs over the phone", text: "Mixed-up appointments, broken communication, no way to track client details and preferences.", tone: "soft" },
          ],
          tr: [
            { kicker: "Müşteri", title: "Randevu için aramak gerekiyor", text: "Zaman kaybı, iletişim zorluğu, güvenilir yorum ve puana ulaşamama.", tone: "soft" },
            { kicker: "İşletme", title: "Takvim telefonla yönetiliyor", text: "Karışan randevular, iletişim kopuklukları, müşteri bilgisini ve tercihlerini takip edememe.", tone: "soft" },
          ],
        },
      },
    ],
  },
  {
    type: "personas",
    tone: "paper",
    tag: t("Personas", "Personalar"),
    title: t("One customer and one business owner.", "Bir müşteri ve bir işletme sahibi."),
    lead: t("The customer uses the mobile app and the business owner uses the panel.", "Müşteri mobil uygulamayı, işletme sahibi paneli kullanıyor."),
    blocks: [
      {
        kind: "personas",
        items: {
          en: [
            {
              name: "Betül, 32",
              role: "Marketing manager · Kadıköy, Istanbul",
              quote: "I want to book between meetings, without making a call.",
              goals: ["Find a trusted salon nearby", "Book quickly in her free time"],
              frustrations: ["No free slots at peak hours", "Little information about salons and staff"],
              portrait: BETUL_PORTRAIT,
            },
            {
              name: "Serkan, 38",
              role: "Hair salon owner · team of four",
              quote: "While I answer the phone, I can’t look after my client.",
              goals: ["Run the calendar from one screen", "See each client’s history and preferences"],
              frustrations: ["Phone bookings get mixed up", "Can’t track how busy each professional is"],
              portrait: SERKAN_PORTRAIT,
            },
          ],
          tr: [
            {
              name: "Betül, 32",
              role: "Pazarlama yöneticisi · Kadıköy, İstanbul",
              quote: "Randevumu mesai arasında, aramadan almak istiyorum.",
              goals: ["Yakınındaki güvenilir salonu bulmak", "Boş vaktinde hızlıca randevu almak"],
              frustrations: ["Yoğun saatlerde uygun saat bulamamak", "Salon ve çalışan hakkında az bilgi"],
              portrait: BETUL_PORTRAIT,
            },
            {
              name: "Serkan, 38",
              role: "Kuaför salonu sahibi · 4 kişilik ekip",
              quote: "Telefona bakarken müşteriyle ilgilenemiyorum.",
              goals: ["Takvimi tek ekrandan yönetmek", "Müşteri geçmişini ve tercihlerini görmek"],
              frustrations: ["Telefonla alınan randevular karışıyor", "Çalışan bazında doluluğu takip edemiyor"],
              portrait: SERKAN_PORTRAIT,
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
    title: t("Six phases in about six months.", "Yaklaşık altı ayda altı aşama."),
    lead: t(
      "The work started with research and the brand. The mobile app, the business panel and web booking were then designed in turn.",
      "Süreç araştırma ve marka çalışmasıyla başladı. Ardından mobil uygulama, işletme paneli ve web randevu sırayla tasarlandı.",
    ),
    blocks: [
      {
        kind: "timeline",
        units: { en: ["M1", "M2", "M3", "M4", "M5", "M6"], tr: ["Ay 1", "Ay 2", "Ay 3", "Ay 4", "Ay 5", "Ay 6"] },
        bars: [
          { label: t("Research and benchmark", "Araştırma ve benchmark"), start: 1, span: 1 },
          { label: t("Brand and foundations", "Marka ve temeller"), start: 1, span: 2 },
          { label: t("Mobile app", "Mobil uygulama"), start: 2, span: 3, highlight: true },
          { label: t("Business panel", "İşletme paneli"), start: 4, span: 2 },
          { label: t("Fast appointment (web)", "Hızlı randevu (web)"), start: 5, span: 2 },
          { label: t("Pitch deck", "Yatırımcı sunumu"), start: 6, span: 1 },
        ],
      },
    ],
  },
  {
    type: "research",
    tone: "surface",
    tag: t("Discovery", "Keşif"),
    title: t("Three findings from the benchmark.", "Benchmark’tan çıkan üç bulgu."),
    lead: t(
      "The customer and business flows of existing booking apps were reviewed screen by screen.",
      "Sektördeki randevu uygulamalarının müşteri ve işletme akışları ekran ekran incelendi.",
    ),
    blocks: [
      {
        kind: "columns",
        items: {
          en: [
            {
              kicker: "Finding 01",
              title: "Booking is long and confusing",
              rows: [
                { label: "In the review", text: "Booking takes many steps, and users can’t see where they are in the flow." },
                { label: "In the design", text: "The flow has four steps: service, professional, date and time, confirmation. Every screen shows a step counter." },
              ],
            },
            {
              kicker: "Finding 02",
              title: "Too little about salons and staff",
              rows: [
                { label: "In the review", text: "Users can’t decide which salon or professional to choose." },
                { label: "In the design", text: "The salon profile shows services, reviews, gallery, team and opening hours." },
              ],
            },
            {
              kicker: "Finding 03",
              title: "Services and prices are unclear",
              rows: [
                { label: "In the review", text: "What a service includes and what it costs isn’t clear." },
                { label: "In the design", text: "Every service row shows a description, duration, price and any discount." },
              ],
            },
          ],
          tr: [
            {
              kicker: "Bulgu 01",
              title: "Randevu akışı uzun ve karışık",
              rows: [
                { label: "İncelemede", text: "Randevu için birçok adım gerekiyor ve kullanıcı akışın neresinde olduğunu göremiyor." },
                { label: "Tasarımda", text: "Akış dört adım: hizmet, çalışan, tarih-saat ve onay. Her ekranda adım sayacı var." },
              ],
            },
            {
              kicker: "Bulgu 02",
              title: "Salon ve çalışan bilgisi eksik",
              rows: [
                { label: "İncelemede", text: "Kullanıcı hangi salonu ya da çalışanı seçeceğine karar veremiyor." },
                { label: "Tasarımda", text: "Salon profilinde hizmetler, yorumlar, galeri, ekip ve çalışma saatleri." },
              ],
            },
            {
              kicker: "Bulgu 03",
              title: "Hizmet ve fiyat belirsiz",
              rows: [
                { label: "İncelemede", text: "Hizmetin neyi kapsadığı ve fiyatı net anlaşılmıyor." },
                { label: "Tasarımda", text: "Her hizmet satırında açıklama, süre, fiyat ve varsa indirim." },
              ],
            },
          ],
        },
      },
    ],
  },
  {
    type: "ia",
    tone: "paper",
    tag: t("Product structure", "Ürün yapısı"),
    title: t("Bookings come in through two channels and end up in one calendar.", "Randevular iki kanaldan gelir, tek takvimde toplanır."),
    asideSide: "start",
    asideDiagram: {
      kind: "products",
      groups: { sources: t("Customer", "Müşteri"), target: t("Business", "İşletme") },
      sources: [
        {
          title: t("Mobile app", "Mobil uygulama"),
          text: t("Member or guest", "Üye ya da misafir"),
          media: { src: `${DIR}/structure-app.png`, alt: t("The top of the app’s home screen", "Uygulamanın anasayfasının üst kısmı"), ratio: "208 / 92" },
        },
        {
          // a no-break space after the dot: when the title wraps, "· web" moves down together
          title: t("Fast appointment · web", "Hızlı randevu · web"),
          text: t("Via the business link", "İşletme bağlantısıyla"),
          media: { src: `${DIR}/structure-fast.png`, alt: t("The top of the web booking page", "Web randevu sayfasının üst kısmı"), ratio: "208 / 92" },
        },
      ],
      target: {
        title: t("Business panel", "İşletme paneli"),
        text: t("One calendar", "Tek takvim"),
        media: { src: `${DIR}/structure-panel.png`, alt: t("The calendar of the business panel", "İşletme panelinin takvimi"), ratio: "208 / 124" },
      },
      edge: t("Booking", "Randevu"),
      alt: t(
        "A diagram: the mobile app and the web booking page both send bookings to the business panel’s calendar",
        "Bir şema: mobil uygulama ve web randevu sayfası, randevuları işletme panelindeki takvime gönderiyor",
      ),
    },
    blocks: [
      {
        kind: "legend",
        items: {
          en: [
            { title: "Mobile app", text: "Explore, salon profile, booking and the AI assistant CG Assist. As a member or a guest." },
            { title: "Fast appointment · web", text: "A link for each business. Booking without the app, verified by an SMS code." },
            { title: "Business panel", text: "Calendar, clients and revenue summary. On desktop and in the mobile browser." },
          ],
          tr: [
            { title: "Mobil uygulama", text: "Keşif, salon profili, randevu ve yapay zekâ asistanı CG Assist. Üye ya da misafir olarak." },
            { title: "Hızlı randevu · web", text: "İşletmeye özel bağlantı. Uygulama indirmeden, SMS koduyla randevu." },
            { title: "İşletme paneli", text: "Takvim, müşteriler ve gelir özeti. Masaüstünde ve mobil tarayıcıda." },
          ],
        },
      },
    ],
  },
  {
    type: "key-screens",
    id: "explore",
    tone: "surface",
    tag: t("01 · Explore", "01 · Keşif"),
    title: t("Searching and filtering salons.", "Salon arama ve filtreleme."),
    lead: t(
      "Explore narrows results by location, date and time, and gender. Results sort by recommended, nearest or top rated.",
      "Keşfet ekranı konum, tarih-saat ve cinsiyet filtresiyle daralıyor. Sonuçlar önerilen, en yakın ya da en yüksek puana göre sıralanıyor.",
    ),
    chips: { en: ["Location", "Date and time", "Sorting"], tr: ["Konum", "Tarih ve saat", "Sıralama"] },
    aside: {
      src: `${DIR}/explore-phones.jpg`,
      alt: t("Three phones: the salon list, the filter sheet and the sorting options", "Üç telefon: salon listesi, filtre sayfası ve sıralama seçenekleri"),
      ratio: "560 / 363",
      fit: "contain",
    },
  },
  {
    type: "key-screens",
    id: "booking",
    tone: "paper",
    tag: t("02 · Booking", "02 · Randevu"),
    title: t("Booking in four steps.", "Randevu dört adımda."),
    lead: t(
      "The step counter sits at the top, and the number of services, total duration and price sit at the bottom. Both stay in place from step to step.",
      "Adım sayacı üstte, seçilen hizmet sayısı ile toplam süre ve tutar altta duruyor. İkisi de adım değişse de yerinde kalıyor.",
    ),
    blocks: [
      {
        kind: "media",
        layout: "four",
        captions: "above",
        items: [
          bookingStep(
            "step-services",
            t("1 · Service", "1 · Hizmet"),
            t("Selected services, duration and price.", "Seçilen hizmetler, süre ve tutar."),
            t("The selected services screen on an iPhone", "Bir iPhone üzerinde seçilen hizmetler ekranı"),
          ),
          bookingStep(
            "step-professional",
            t("2 · Professional", "2 · Çalışan"),
            t("“Any professional” or one per service.", "“Fark etmez” ya da hizmet başına seçim."),
            t("The professional selection screen on an iPhone", "Bir iPhone üzerinde çalışan seçimi ekranı"),
          ),
          bookingStep(
            "step-time",
            t("3 · Date and time", "3 · Tarih ve saat"),
            t("Times grouped into morning, afternoon and evening.", "Saatler sabah, öğle ve akşam olarak gruplu."),
            t("The date and time screen on an iPhone", "Bir iPhone üzerinde tarih ve saat ekranı"),
          ),
          bookingStep(
            "step-confirm",
            t("4 · Confirm", "4 · Onay"),
            t("Date, professionals, price and notes on one screen.", "Tarih, çalışanlar, tutar ve not tek ekranda."),
            t("The review and confirm screen on an iPhone", "Bir iPhone üzerinde gözden geçirme ve onay ekranı"),
          ),
        ],
      },
    ],
  },
  {
    type: "key-screens",
    id: "assist",
    tone: "surface",
    tag: t("03 · CG Assist", "03 · CG Assist"),
    title: t("An AI-powered skincare assistant.", "Yapay zekâ destekli cilt asistanı."),
    lead: t(
      "CG Assist is the AI assistant inside the app. The user sends a photo of their face, and the assistant analyses the skin and suggests care products for that person.",
      "CG Assist, uygulamanın içindeki yapay zekâ asistanı. Kullanıcı yüz fotoğrafını gönderiyor, asistan cildi analiz ediyor ve kişiye özel bakım ürünleri öneriyor.",
    ),
    chips: { en: ["AI", "Skin analysis", "Personalised suggestions"], tr: ["Yapay zekâ", "Cilt analizi", "Kişiye özel öneri"] },
    aside: {
      src: `${DIR}/assist-phones.jpg`,
      alt: t(
        "Two phones: the assistant analysing a face photo, and its list of suggested products",
        "İki telefon: yüz fotoğrafını analiz eden asistan ve önerdiği ürünlerin listesi",
      ),
      ratio: "560 / 600",
      fit: "contain",
    },
  },
  {
    type: "key-screens",
    id: "panel",
    tone: "paper",
    tag: t("04 · Business panel", "04 · İşletme paneli"),
    title: t("The calendar filters by team member.", "Takvim, çalışana göre filtreleniyor."),
    lead: t(
      "The calendar has month, week, day and list views. A mini calendar and a team filter sit on the left, and each professional’s appointments appear in their own colour. The dashboard sums up revenue, clients and appointments.",
      "Takvimde ay, hafta, gün ve liste görünümü var. Solda mini takvim ve ekip filtresi duruyor, her çalışanın randevusu kendi renginde görünüyor. Gösterge paneli gelir, müşteri ve randevu özetini veriyor.",
    ),
    chips: { en: ["Calendar", "Dashboard", "Mobile view"], tr: ["Takvim", "Gösterge paneli", "Mobil görünüm"] },
    blocks: [
      {
        kind: "media",
        layout: "two",
        items: [
          {
            src: `${DIR}/panel-calendar.png`,
            alt: t("The panel’s calendar in a desktop browser, with the team filter on the left", "Masaüstü tarayıcıda panelin takvimi, solda ekip filtresi"),
            ratio: "1200 / 923",
            frame: "stage",
            pan: true,
          },
          {
            src: `${DIR}/dashboard-desktop.png`,
            alt: t("The dashboard in a desktop browser", "Masaüstü tarayıcıda gösterge paneli"),
            ratio: "1582 / 1256",
            frame: "stage",
            pan: true,
          },
          {
            src: `${DIR}/dashboard-phone.webp`,
            alt: t("The dashboard on a phone", "Telefonda gösterge paneli"),
            ratio: "536 / 1084",
            frame: "stage",
          },
        ],
      },
    ],
  },
  {
    type: "key-screens",
    id: "fast",
    tone: "paper",
    tag: t("05 · Fast appointment", "05 · Hızlı randevu"),
    title: t("Booking without the app.", "Uygulama indirmeden randevu."),
    lead: t(
      "Every business has its own link. The same four steps open in the browser. No account is needed: the booking is verified with a name, a phone number and an SMS code.",
      "Her işletmenin kendi bağlantısı var. Aynı dört adım tarayıcıda açılıyor. Üyelik istenmiyor, randevu ad, telefon ve SMS koduyla doğrulanıyor.",
    ),
    blocks: [
      {
        kind: "media",
        items: [
          {
            src: `${DIR}/fast-appointment.png`,
            alt: t("The fast appointment page on a laptop and on a phone", "Dizüstü bilgisayarda ve telefonda hızlı randevu sayfası"),
            ratio: "2400 / 1407",
            frame: "none",
            // the file has a transparent ground: nothing is drawn behind it, so no box shows in either theme
            field: "transparent",
          },
        ],
      },
      {
        kind: "flow",
        style: "chips",
        nodes: {
          en: ["Service", "Professional", "Date and time", "Confirm", "Personal details", "SMS code", "Appointment booked"],
          tr: ["Hizmet", "Çalışan", "Tarih ve saat", "Onay", "Kişisel bilgiler", "SMS kodu", "Randevu oluşturuldu"],
        },
      },
    ],
  },
  {
    type: "key-screens",
    id: "screens",
    tone: "surface",
    tag: t("Selected screens", "Öne çıkan ekranlar"),
    title: t("Six mobile app screens.", "Mobil uygulamadan altı ekran."),
    lead: t("Click a screen to enlarge it.", "Büyütmek için ekrana tıklayın."),
    blocks: [
      {
        kind: "media",
        layout: "three",
        captions: "above",
        items: [
          keyScreen(
            "key-home",
            t("Home", "Anasayfa"),
            t("Offers, popular services and favourite salons on the first screen.", "Kampanya, popüler hizmetler ve favori salonlar ilk ekranda."),
            t("The home screen on an iPhone", "Bir iPhone üzerinde anasayfa"),
          ),
          keyScreen(
            "key-venue-profile",
            t("Salon profile", "Salon profili"),
            t(
              "There are Services, Reviews and About tabs. The booking button stays at the bottom.",
              "Hizmetler, yorumlar ve hakkında sekmeleri var. Randevu butonu altta sabit duruyor.",
            ),
            t("A salon profile on an iPhone", "Bir iPhone üzerinde salon profili"),
          ),
          keyScreen(
            "key-select-services",
            t("Service selection", "Hizmet seçimi"),
            t("Categories are tabs at the top. Every row shows duration and price.", "Kategoriler üstte sekme olarak duruyor. Her satırda süre ve fiyat var."),
            t("The service selection screen on an iPhone", "Bir iPhone üzerinde hizmet seçimi ekranı"),
          ),
          keyScreen(
            "key-explore-cards",
            t("Explore · card view", "Keşfet · kart görünümü"),
            t("The same results as a list or as cards.", "Aynı sonuçlar liste ya da kart görünümünde."),
            t("Explore in card view on an iPhone", "Bir iPhone üzerinde kart görünümünde Keşfet"),
          ),
          keyScreen(
            "key-upcoming",
            t("My appointments", "Randevularım"),
            t(
              "Upcoming and past appointments are in two tabs. Reschedule and cancel are on the card.",
              "Yaklaşan ve geçmiş randevular iki sekmede. Erteleme ve iptal kartın üzerinde.",
            ),
            t("The appointments list on an iPhone", "Bir iPhone üzerinde randevu listesi"),
          ),
          keyScreen(
            "key-login",
            t("Sign-in", "Giriş"),
            t("Continue with an account or as a guest.", "Üyelikle ya da misafir olarak devam."),
            t("The sign-in screen on an iPhone", "Bir iPhone üzerinde giriş ekranı"),
          ),
        ],
      },
    ],
  },
  {
    type: "visual-design",
    tone: "surface",
    tag: t("Brand and design system", "Marka ve tasarım sistemi"),
    title: t("The same visual language in all three products.", "Üç üründe aynı görsel dil."),
    lead: t(
      "The logo mark and the wordmark are built on a grid of circles. Colour, type and icon set are the same in the mobile app, the panel and web booking.",
      "Logo işareti ve yazı, daire ızgarası üzerine kurulu. Renk, tipografi ve ikon seti mobil uygulamada, panelde ve web randevuda aynı.",
    ),
    blocks: [
      {
        kind: "bento",
        cells: [
          {
            type: "image",
            label: t("Logo mark construction", "Logo işaretinin yapımı"),
            span: 3,
            media: { src: `${DIR}/bento-logo-construction.png`, alt: t("The logo mark drawn on its grid of circles", "Daire ızgarası üzerinde çizilmiş logo işareti"), ratio: "288 / 204" },
          },
          {
            type: "image",
            label: t("Wordmark construction", "Logo yazısının yapımı"),
            span: 6,
            media: { src: `${DIR}/bento-wordmark-construction.png`, alt: t("The wordmark drawn on guide lines and circles", "Kılavuz çizgileri ve daireler üzerinde çizilmiş logo yazısı"), ratio: "592 / 204" },
          },
          {
            type: "image",
            label: t("Logo", "Logo"),
            span: 3,
            media: { src: `${DIR}/bento-logo.png`, alt: t("The white CareGarden logo on a blue-to-teal gradient", "Maviden turkuaza geçen zemin üzerinde beyaz CareGarden logosu"), ratio: "288 / 204" },
          },
          {
            type: "image",
            label: t("Brand application", "Marka uygulaması"),
            span: 6,
            media: {
              src: `${DIR}/bento-photo.jpg`,
              alt: t("The logo over a photograph, with the brand’s ribbon, star and leaf shapes", "Bir fotoğrafın üzerinde logo ve markanın şerit, yıldız ve yaprak şekilleri"),
              ratio: "592 / 424",
            },
          },
          {
            type: "image",
            label: t("Type and pattern", "Tipografi ve desen"),
            span: 3,
            media: {
              src: `${DIR}/bento-type-pattern.png`,
              alt: t("The letters Aa set in Satoshi, above a pattern of logo marks", "Satoshi ile dizilmiş Aa harfleri ve altında logo işaretlerinden bir desen"),
              ratio: "288 / 424",
            },
          },
          {
            type: "colours",
            label: t("Colour", "Renk"),
            span: 3,
            swatches: [
              { name: same("Primary"), value: PRIMARY },
              { name: same("Secondary"), value: SECONDARY },
              { name: same("Primary soft"), value: PRIMARY_SOFT },
              { name: same("Ink"), value: INK },
            ],
          },
        ],
      },
    ],
  },
  {
    type: "decisions",
    tone: "surface",
    tag: t("Decisions", "Kararlar"),
    title: t("Four design decisions.", "Dört tasarım kararı."),
    blocks: [
      {
        kind: "cards",
        numbered: true,
        items: {
          en: [
            {
              title: "“Any professional” comes first",
              body: "On the professional step the first option is “any professional”, which gives the most availability. Those who prefer can pick one per service.",
            },
            {
              title: "Browsing without an account",
              body: "Home and the booking flow open in guest mode. Sign-in is asked for inside the flow, on a card.",
            },
            {
              title: "An SMS code instead of an account on the web",
              body: "Fast appointment creates no account. A name, email, phone number and SMS code complete the booking.",
            },
            {
              title: "A colour for each service",
              body: "Haircut is blue, colouring teal, manicure red, skin care orange. The same colours appear in the app, on the web and in the panel’s charts.",
            },
          ],
          tr: [
            {
              title: "“Fark etmez” ilk seçenek",
              body: "Çalışan adımında ilk seçenek “fark etmez” ve en çok müsaitliği veriyor. İsteyen, her hizmet için ayrı çalışan seçiyor.",
            },
            {
              title: "Üye olmadan gezinme",
              body: "Anasayfa ve randevu akışı misafir olarak açılıyor. Giriş, akışın içinde bir kartla isteniyor.",
            },
            {
              title: "Webde üyelik yerine SMS kodu",
              body: "Hızlı randevuda hesap açılmıyor. Ad, e-posta, telefon ve SMS koduyla randevu tamamlanıyor.",
            },
            {
              title: "Her hizmetin kendi rengi",
              body: "Saç kesimi mavi, boya turkuaz, manikür kırmızı, cilt bakımı turuncu. Aynı renkler uygulamada, webde ve panel grafiklerinde kullanılıyor.",
            },
          ],
        },
      },
    ],
  },
  {
    type: "solution",
    id: "all-screens",
    tone: "surface",
    tag: t("All screens", "Tüm ekranlar"),
    title: t("324 screens in three products.", "Üç üründe toplam 324 ekran."),
    lead: t(
      "The mobile app has 16 flows and a guest mode. The panel is designed for desktop and mobile, and web booking for three screen widths. Empty, no-data and offline states are included in the count.",
      "Mobil uygulamada 16 akış ve misafir modu var. Panel masaüstü ve mobil için, web randevu üç ekran genişliği için tasarlandı. Boş, veri yok ve bağlantı yok durumları da sayıya dahil.",
    ),
    blocks: [
      {
        kind: "media",
        items: [
          {
            src: `${DIR}/canvas.jpg`,
            alt: t("Rows of mobile app screens on the design canvas", "Tasarım tuvalinde sıra sıra mobil uygulama ekranları"),
            ratio: "1200 / 575",
            frame: "none",
            pan: true,
          },
        ],
      },
    ],
  },
];

export const CAREGARDEN: Project = {
  slug: "caregarden",
  title: same("CareGarden"),
  // shown as the small line on the work card; the project's own name would only repeat the title
  company: "Start-up",
  industry: "beauty",
  platforms: { en: ["Mobile", "Web"], tr: ["Mobil", "Web"] },
  role: t("Product Designer", "Ürün Tasarımcısı"),
  team: t("3 people · design, frontend, backend", "3 kişi · tasarım, frontend, backend"),
  people: [
    { name: "Mert Can Bakır", href: SITE.linkedin },
    { name: "Tolgahan Özcan", href: "https://www.linkedin.com/in/tolgahanozcan/" },
    { name: "Mert Demirkıran", href: "https://www.linkedin.com/in/mertdemirkiran/" },
  ],
  scope: t("Mobile app, business panel, web booking", "Mobil uygulama, işletme paneli, web randevu"),
  tools: ["Figma"],
  summary: t(
    "An appointment platform for hair and beauty salons: a mobile app for customers, an admin panel for businesses and a web link for booking without the app.",
    "Kuaför ve güzellik salonları için randevu platformu: müşteriye mobil uygulama, işletmeye yönetim paneli, uygulama indirmeden randevu için web bağlantısı.",
  ),
  seo: {
    title: t("CareGarden — Salon Booking UX/UI Case Study", "CareGarden — Salon Randevu Vaka Çalışması"),
    description: t(
      "Salon appointment platform UX/UI case study: a customer mobile app, a business panel and web booking without the app. 324 screens on one design system.",
      "Kuaför ve güzellik salonları için randevu platformu UX/UI vaka çalışması: müşteri uygulaması, işletme paneli ve uygulama indirmeden web randevu. 324 ekran.",
    ),
  },
  glance: {
    challenge: t(
      "Appointments are booked by phone. Customers lose time, and businesses struggle to keep appointments and client details in order.",
      "Randevu telefonla alınıyor. Müşteri zaman kaybediyor, işletme randevuları ve müşteri bilgisini düzenli tutmakta zorlanıyor.",
    ),
    approach: t(
      "Three products on one booking flow: a mobile app for customers, a panel for businesses and a web link that books without the app.",
      "Tek randevu akışı üzerinde üç ürün: müşteriye mobil uygulama, işletmeye panel ve uygulama indirmeden randevu alan bir web bağlantısı.",
    ),
    outcome: t(
      "324 screens across three products on one design system. The project was selected for the BTM Camp programme.",
      "Üç üründe 324 ekran, tek tasarım sistemi. Proje BTM Kamp programına seçildi.",
    ),
  },
  layout: "bands",
  // the brand's primary and secondary: the hero takes the primary as it is, the secondary marks the industry and the full stop
  theme: { brand: PRIMARY, brandInk: "#ffffff", accent: SECONDARY, accentInk: "#0a0a0a" },
  stats: [
    { value: "3", label: t("products · app, panel, web", "ürün · mobil, panel, web") },
    { value: "213", label: t("mobile screens", "mobil ekran") },
    { value: "40", label: t("panel screens", "panel ekranı") },
    { value: "71", label: t("web booking screens", "web randevu ekranı") },
  ],
  heroArt: {
    src: `${DIR}/hero-cover.png`,
    alt: t("Two iPhones: the home screen in front, the date and time step behind it", "İki iPhone: önde anasayfa, arkasında tarih ve saat adımı"),
    ratio: "560 / 612",
  },
  overview: {
    statement: t("A booking system in three products.", "Üç üründen oluşan bir randevu sistemi."),
    media: {
      src: `${DIR}/overview-logo.png`,
      alt: t("The CareGarden logo on a light blue card", "Açık mavi bir kart üzerinde CareGarden logosu"),
      ratio: "560 / 420",
    },
  },
  sections: SECTIONS,
  tags: { en: ["Beauty", "Mobile", "Web", "Design system"], tr: ["Güzellik", "Mobil", "Web", "Tasarım sistemi"] },
  // the approved cover is drawn in Figma (the app's home screen in a flat phone frame, over a faint pattern of the service icons) and shown as an image
  cover: {
    field: PRIMARY,
    ink: "#ffffff",
    motif: "booking",
    subtitle: same("Salon Appointment Platform"),
    src: `${DIR}/cover-v5.png`,
    wideSrc: `${DIR}/cover-wide-v5.png`,
    titled: true,
    alt: t("CareGarden: the app’s home screen on a phone, over a faint pattern of service icons", "CareGarden: soluk hizmet simgeleri deseni üzerinde, telefonda uygulamanın ana ekranı"),
  },
};
