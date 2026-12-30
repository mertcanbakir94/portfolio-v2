/* ============================================================
   Tovivu — exam-prep mobile app (freelance).
   Content mirrors the approved Figma drafts (TR 785:65, EN 785:243): product-centric, no first person.
   Numbers are counted from the working file.
   Images live under public/work/tovivu/.
   ============================================================ */
import type { L } from "@/lib/i18n/config";
import type { Media, Section } from "@/lib/case-study/types";
import type { Project } from "@/lib/work";

const t = (en: string, tr: string): L => ({ en, tr });
/** Product and token names that read the same in both languages. */
const same = (s: string): L => ({ en: s, tr: s });

const DIR = "/work/tovivu";
const PHONE_RATIO = "375 / 812";
/** The cover render: two iPhones on a transparent ground, used in the hero and on the work card. */
const HERO_COVER = `${DIR}/hero-cover.png`;
const HERO_COVER_RATIO = "1400 / 2063";

/* A mockup card beside a section: 560 × 600 in the draft. The hand runs past the card,
   so the exported image is larger than the card and `bleed` says by how much (in % of the card). */
const MOCKUP_CARD_RATIO = "560 / 600";

/* Colour scales from the Foundations page, light to dark. */
const PRIMARY_SCALE = ["#FDEEC0", "#FBE18F", "#F9D45E", "#F8C72C", "#F7C014", "#E9B308", "#C29507", "#9A7605", "#735804", "#4B3A03"];
const SECONDARY_SCALE = ["#8AA5D4", "#6488C7", "#426DB6", "#355690", "#2E4B7E", "#27406B", "#1C2E4D", "#111C2F", "#060A11"];
/* Backgrounds of the app's two themes. */
const APP_BG_LIGHT = "#F2F5F8";
const APP_BG_DARK = "#181B25";

const PORTRAIT_RATIO = "120 / 144";
const ELIF_PORTRAIT: Media = { src: `${DIR}/persona-elif.jpg`, alt: t("Portrait of a high-school student", "Bir lise öğrencisinin portresi"), ratio: PORTRAIT_RATIO };
const EMRE_PORTRAIT: Media = { src: `${DIR}/persona-emre.jpg`, alt: t("Portrait of a young man", "Genç bir adamın portresi"), ratio: PORTRAIT_RATIO };

/**
 * One version of the streak card, shown whole on a panel of a fixed shape. The images are
 * flattened onto the app's light background, so the panel takes the same colour and no edge shows.
 */
function streakCard(file: string, alt: L): Media {
  return { src: `${DIR}/${file}.png`, alt, ratio: "349 / 320", fit: "contain", field: APP_BG_LIGHT };
}

/**
 * A key screen in the iPhone mockup: the render is exported on white, for a white band.
 * `<file>-full.png` is the same phone, larger and on a transparent ground, opened when it is clicked.
 */
function keyScreen(file: string, title: L, caption: L, alt: L): Media {
  return { src: `${DIR}/${file}.jpg`, full: `${DIR}/${file}-full.png`, alt, ratio: "780 / 1609", frame: "mockup", title, caption };
}

const SECTIONS: Section[] = [
  {
    type: "role",
    lead: t(
      "Tovivu breaks YKS, KPSS and LGS subjects into video lessons, question sets and daily tasks. Version two is live, with 191 screens and a design system in light and dark themes.",
      "Tovivu; YKS, KPSS ve LGS konularını video derslere, soru setlerine ve günlük görevlere bölüyor. İkinci sürüm, 191 ekran ve açık/koyu temalı bir tasarım sistemiyle yayında.",
    ),
    blocks: [
      {
        kind: "list",
        style: "chips",
        items: {
          en: ["UI audit", "Benchmark", "Information architecture", "User flows", "UI design", "Design system"],
          tr: ["UI audit", "Benchmark", "Bilgi mimarisi", "Kullanıcı akışları", "UI tasarımı", "Tasarım sistemi"],
        },
      },
    ],
  },
  {
    type: "problem",
    tone: "ink",
    tag: t("Problem", "Problem"),
    title: t("The content was there. A plan and a habit were missing.", "İçerik vardı. Eksik olan plan ve alışkanlıktı."),
    lead: t(
      "Two student questions shape the product’s two core areas.",
      "Öğrencinin iki sorusu, ürünün iki ana bölümünü belirliyor.",
    ),
    aside: {
      src: `${DIR}/problem-study.jpg`,
      alt: t("A student at a desk in the evening, holding a phone over open notebooks", "Akşam masasında, açık defterlerin üzerinde telefonuna bakan bir öğrenci"),
      ratio: "560 / 520",
    },
    blocks: [
      {
        kind: "columns",
        stack: true,
        items: {
          en: [
            { kicker: "Habit", title: "“Why would I come back tomorrow?”", text: "Streak, gems, lives, leaderboard, friend invites.", tone: "soft" },
            { kicker: "Direction", title: "“What should I study today?”", text: "Roadmap, daily tasks, Continue where you left off, For you.", tone: "soft" },
          ],
          tr: [
            { kicker: "Alışkanlık", title: "“Yarın neden geri geleyim?”", text: "Seri, elmas, can, liderlik tablosu, arkadaş daveti.", tone: "soft" },
            { kicker: "Yön", title: "“Bugün neye çalışayım?”", text: "Yol Haritası, günlük görevler, Kaldığın Yerden Devam Et, Sana Özel.", tone: "soft" },
          ],
        },
      },
    ],
  },
  {
    type: "personas",
    tone: "paper",
    tag: t("Personas", "Personalar"),
    title: t("Two students, two ways of studying.", "İki öğrenci, iki farklı çalışma düzeni."),
    lead: t(
      "One studies every day on a routine, the other uses short gaps during the day.",
      "Biri her gün düzenli çalışıyor, diğeri gün içindeki kısa boşlukları kullanıyor.",
    ),
    blocks: [
      {
        kind: "personas",
        items: {
          en: [
            {
              name: "Elif, 17",
              role: "Final year of high school · preparing for YKS",
              quote: "I have the time. I just don’t know what to open first.",
              goals: ["Study a little every day", "Reach her target net score"],
              frustrations: ["A lot of content, no clear order", "Loses the routine in exam weeks"],
              portrait: ELIF_PORTRAIT,
            },
            {
              name: "Emre, 24",
              role: "Works part-time · preparing for KPSS",
              quote: "I study on the bus, on a break, in any gap I find.",
              goals: ["Use 20–30 minute gaps", "Repeat weak topics"],
              frustrations: ["Long videos", "Plans that don’t fit his schedule"],
              portrait: EMRE_PORTRAIT,
            },
          ],
          tr: [
            {
              name: "Elif, 17",
              role: "12. sınıf · YKS’ye hazırlanıyor",
              quote: "Vaktim var ama önce neyi açacağımı bilmiyorum.",
              goals: ["Her gün biraz çalışmak", "Hedef netine ulaşmak"],
              frustrations: ["İçerik çok, sıra belli değil", "Sınav haftalarında düzen bozuluyor"],
              portrait: ELIF_PORTRAIT,
            },
            {
              name: "Emre, 24",
              role: "Yarı zamanlı çalışıyor · KPSS’ye hazırlanıyor",
              quote: "Otobüste, molada, bulduğum her boşlukta çalışıyorum.",
              goals: ["20–30 dakikalık boşlukları kullanmak", "Zayıf konuları tekrar etmek"],
              frustrations: ["Uzun videolar", "Vaktine uymayan planlar"],
              portrait: EMRE_PORTRAIT,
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
    title: t("Six weeks, six phases.", "Altı hafta, altı aşama."),
    lead: t(
      "The Roadmap ties into every other flow, so it came last.",
      "Yol Haritası diğer akışlara bağlandığı için en sona kaldı.",
    ),
    blocks: [
      {
        kind: "timeline",
        units: { en: ["W1", "W2", "W3", "W4", "W5", "W6"], tr: ["H1", "H2", "H3", "H4", "H5", "H6"] },
        bars: [
          { label: t("Audit and benchmark", "Audit ve benchmark"), start: 1, span: 1 },
          { label: t("Information architecture and flows", "Bilgi mimarisi ve akışlar"), start: 1, span: 2 },
          { label: t("Main screens", "Ana ekranlar"), start: 2, span: 3 },
          { label: t("Design system and dark theme", "Tasarım sistemi ve koyu tema"), start: 3, span: 3 },
          { label: t("Habit and Roadmap", "Alışkanlık ve Yol Haritası"), start: 4, span: 2, highlight: true },
          { label: t("Handoff", "Handoff"), start: 6, span: 1 },
        ],
      },
    ],
  },
  {
    type: "research",
    tone: "surface",
    tag: t("Discovery", "Keşif"),
    title: t("Familiar patterns, tuned for exam prep.", "Tanıdık kalıplar, sınav hazırlığına göre."),
    lead: t(
      "Interactions students already know stay as they are; what doesn’t fit exam prep changes.",
      "Öğrencinin zaten bildiği etkileşimler korunuyor; sınava uymayan kısımlar değişiyor.",
    ),
    blocks: [
      {
        kind: "columns",
        items: {
          en: [
            {
              kicker: "Reference",
              title: "Music app",
              rows: [
                { label: "Kept", text: "Up next and Similar tabs, playlists, a mini player, offline mode." },
                { label: "Adapted", text: "The unit is a topic, not a song: lists show progress and a “watched” mark." },
              ],
            },
            {
              kicker: "Reference",
              title: "Language-learning game",
              rows: [
                { label: "Kept", text: "Onboarding questions, a daily path, the streak calendar, lives." },
                { label: "Adapted", text: "Calendar days instead of levels; four tasks each day." },
              ],
            },
            {
              kicker: "Reference",
              title: "Loyalty apps",
              rows: [
                { label: "Kept", text: "Step-by-step rewards, “How do I earn?” and invite codes." },
                { label: "Adapted", text: "The reward unit is the gem; ads and surveys earn gems too." },
              ],
            },
          ],
          tr: [
            {
              kicker: "Referans",
              title: "Müzik uygulaması",
              rows: [
                { label: "Alınan", text: "Sıradaki ve Benzer sekmeleri, çalma listeleri, mini oynatıcı, çevrimdışı mod." },
                { label: "Uyarlanan", text: "Birim şarkı değil konu: listelerde ilerleme yüzdesi ve “izlendi” işareti." },
              ],
            },
            {
              kicker: "Referans",
              title: "Dil öğrenme oyunu",
              rows: [
                { label: "Alınan", text: "Onboarding soruları, günlük yol, seri takvimi, can." },
                { label: "Uyarlanan", text: "Seviye yerine takvim günü; her günde dört görev." },
              ],
            },
            {
              kicker: "Referans",
              title: "Sadakat uygulamaları",
              rows: [
                { label: "Alınan", text: "Adım adım ödül, “Nasıl kazanırım?” ve davet kodu." },
                { label: "Uyarlanan", text: "Ödül birimi elmas; reklam ve anketle de kazanılıyor." },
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
    tag: t("Information architecture", "Bilgi mimarisi"),
    title: t("Four core sections in the tab bar,", "Dört ana bölüm alt barda,"),
    titleMuted: t("tools in the side menu.", "araçlar yan menüde."),
    asideSide: "start",
    asideDiagram: {
      picker: "TYT",
      tabs: { en: ["Home", "Lessons", "Playlists", "Roadmap"], tr: ["Anasayfa", "Dersler", "Liste", "Yol Haritası"] },
      active: 0,
      menuTitle: t("Side menu", "Yan menü"),
      menu: { en: ["Question bank", "Mock exams", "Flashcards", "Lesson notes"], tr: ["Soru bankası", "Denemeler", "Bilgi kartları", "Ders notları"] },
      alt: t(
        "A phone wireframe: an exam picker in the top bar, four tabs in the tab bar, and the side menu with the question bank, mock exams, flashcards and lesson notes",
        "Bir telefon taslağı: üst barda sınav seçici, alt barda dört sekme ve soru bankası, denemeler, bilgi kartları ve ders notlarının olduğu yan menü",
      ),
    },
    blocks: [
      {
        kind: "legend",
        items: {
          en: [
            { title: "Top bar", text: "The exam picker is on every screen; the choice changes all content." },
            { title: "Tab bar", text: "Four sections opened daily, one tap away." },
            { title: "Side menu", text: "Less frequent tools, opened from the menu icon." },
          ],
          tr: [
            { title: "Üst bar", text: "Sınav seçici her ekranda; seçim tüm içeriği değiştiriyor." },
            { title: "Alt bar", text: "Her gün açılan dört bölüm, tek dokunuş uzakta." },
            { title: "Yan menü", text: "Seyrek kullanılan araçlar, menü simgesiyle açılıyor." },
          ],
        },
      },
    ],
  },
  {
    type: "key-screens",
    id: "setup",
    tone: "surface",
    tag: t("01 · Onboarding", "01 · Onboarding"),
    title: t("One question per screen.", "Her ekranda tek soru."),
    lead: t(
      "Exam, goal and daily study time, chosen in three steps. Time options show the outcome too: “25 minutes · +22 net a week”.",
      "Sınav, hedef ve günlük süre üç adımda seçiliyor. Süre seçenekleri sonucu da gösteriyor: “25 dakika · Haftada +22 net”.",
    ),
    chips: { en: ["Exam", "Goal", "Daily time"], tr: ["Sınav", "Hedef", "Günlük süre"] },
    aside: {
      src: `${DIR}/setup-phones.jpg`,
      alt: t("Three setup screens: exam or grade, this year’s goal, and daily study time", "Üç kurulum ekranı: sınav ya da sınıf, bu yılki hedef ve günlük çalışma süresi"),
      ratio: "560 / 363",
      fit: "contain",
    },
  },
  {
    type: "key-screens",
    id: "habit",
    tone: "paper",
    tag: t("02 · Habit", "02 · Alışkanlık"),
    title: t("Three reasons to come back every day.", "Her gün geri dönmek için üç neden."),
    lead: t(
      "Streak, gems and lives sit at the top of Home. Each opens its own screen; gems can skip a Roadmap task.",
      "Seri, elmas ve can anasayfanın en üstünde. Her biri kendi ekranını açıyor; elmasla Yol Haritası’nda bir görev geçilebiliyor.",
    ),
    chips: { en: ["Daily streak", "Gems", "Lives"], tr: ["Günlük seri", "Elmas", "Can"] },
    asideSide: "start",
    aside: {
      src: `${DIR}/habit-hand.jpg`,
      alt: t("A hand holding a phone that shows the daily streak calendar", "Günlük seri takvimini gösteren telefonu tutan bir el"),
      ratio: MOCKUP_CARD_RATIO,
      bleed: { left: 37.5, bottom: 15.6667 },
    },
  },
  {
    type: "key-screens",
    id: "lessons",
    tone: "surface",
    tag: t("03 · Lessons", "03 · Dersler"),
    title: t("Lessons play like a playlist.", "Dersler, bir çalma listesi gibi akıyor."),
    lead: t(
      "A player, Up next and Similar tabs, a mini player and offline lists. The difference: completion percentage and a “watched” mark.",
      "Oynatıcı, Sıradaki ve Benzer sekmeleri, mini oynatıcı ve çevrimdışı listeler. Farkı: tamamlanma yüzdesi ve “izlendi” işareti.",
    ),
    chips: { en: ["Player", "Up next", "Playlists"], tr: ["Oynatıcı", "Sıradaki", "Çalma listeleri"] },
    aside: {
      src: `${DIR}/lessons-hand.jpg`,
      alt: t("A hand holding a phone that shows the unit list of the Mathematics lesson", "Matematik dersinin ünite listesini gösteren telefonu tutan bir el"),
      ratio: MOCKUP_CARD_RATIO,
      bleed: { right: 38.3929, bottom: 13.3333 },
    },
  },
  {
    type: "key-screens",
    id: "plan",
    tone: "ink",
    tag: t("04 · Roadmap", "04 · Yol Haritası"),
    title: t("Four tasks, every day.", "Her gün, dört görev."),
    lead: t(
      "Each point on the path is a calendar day. The 30 or 60-day programme ends with a general review and a summary screen.",
      "Yoldaki her nokta bir takvim günü. 30 ya da 60 günlük program, genel tekrar ve özet ekranıyla bitiyor.",
    ),
    chips: { en: ["Daily path", "Task list", "Summary"], tr: ["Günlük yol", "Görev listesi", "Özet"] },
    asideSide: "start",
    aside: {
      src: `${DIR}/plan-phones.jpg`,
      alt: t("Three phones: the roadmap, the daily streak and the completion summary", "Üç telefon: yol haritası, günlük seri ve tamamlama özeti"),
      ratio: "560 / 506",
      fit: "contain",
    },
  },
  {
    type: "key-screens",
    id: "screens",
    tone: "surface",
    tag: t("Selected screens", "Öne çıkan ekranlar"),
    title: t("Six selected screens.", "Öne çıkan altı ekran."),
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
            t(
              "Exam countdown and weekly streak, before any content.",
              "Sınav geri sayımı ve haftalık seri, içerikten önce.",
            ),
            t("The home screen on an iPhone", "Bir iPhone üzerinde anasayfa"),
          ),
          keyScreen(
            "key-player",
            t("Player", "Oynatıcı"),
            t(
              "Ten-second skips back and forward; Up next and Similar below.",
              "10 saniyelik ileri-geri atlama; altında Sıradaki ve Benzer.",
            ),
            t("The lesson player on an iPhone", "Bir iPhone üzerinde ders oynatıcı"),
          ),
          keyScreen(
            "key-question-bank",
            t("Question bank", "Soru Bankası"),
            t(
              "Same layout as lessons: subject, then unit.",
              "Derslerle aynı düzen: önce ders, sonra ünite.",
            ),
            t("The question bank on an iPhone", "Bir iPhone üzerinde soru bankası"),
          ),
          keyScreen(
            "key-mock-exams",
            t("Mock exams", "Online Deneme"),
            t(
              "Each mock exam lists its duration and date.",
              "Her denemenin süresi ve tarihi listede görünüyor.",
            ),
            t("The mock exam list on an iPhone", "Bir iPhone üzerinde deneme listesi"),
          ),
          keyScreen(
            "key-flashcards",
            t("Flashcards", "Bilgi Kartları"),
            t(
              "Cards are grouped into series by unit.",
              "Kartlar ünitelere göre serilere ayrılıyor.",
            ),
            t("The flashcard series of a unit on an iPhone", "Bir iPhone üzerinde bir ünitenin bilgi kartı serileri"),
          ),
          keyScreen(
            "key-gems",
            t("Gems", "Elmas"),
            t(
              "Daily reward and ways to earn, on one screen.",
              "Günlük ödül ve kazanma yolları tek ekranda.",
            ),
            t("The gems sheet on an iPhone", "Bir iPhone üzerinde elmas sayfası"),
          ),
        ],
      },
    ],
  },
  {
    type: "visual-design",
    tone: "mist",
    tag: t("Design system", "Tasarım sistemi"),
    title: t("One token set, two themes.", "Tek token seti, iki tema."),
    lead: t(
      "Components bind to role tokens such as text, background and border instead of colour values. Switching theme moves all 191 screens to dark without redrawing.",
      "Bileşenler renk kodu yerine text, background ve border gibi rol token’larına bağlı. Tema değişince 191 ekran yeniden çizilmeden koyu temaya geçiyor.",
    ),
    blocks: [
      {
        kind: "bento",
        cells: [
          {
            type: "scales",
            label: t("Colour", "Renk"),
            span: 6,
            scales: [
              { name: "Primary · #EAB308", colors: PRIMARY_SCALE },
              { name: "Secondary · #27406B", colors: SECONDARY_SCALE },
            ],
            roles: [
              { name: same("text-default"), value: APP_BG_DARK },
              { name: same("bg-default"), value: APP_BG_LIGHT },
              { name: same("info"), value: "#7A53D0" },
              { name: same("error"), value: "#D0493B" },
            ],
          },
          {
            type: "media",
            label: t("Type", "Tipografi"),
            span: 3,
            media: { src: `${DIR}/bento-type.svg`, alt: t("The letters Aa set in Quicksand", "Quicksand ile dizilmiş Aa harfleri"), ratio: "124 / 75" },
            lines: { en: ["Quicksand · headings", "Barlow · subheadings and body"], tr: ["Quicksand · başlıklar", "Barlow · alt başlık ve gövde"] },
          },
          {
            type: "media",
            label: t("Icons", "İkonlar"),
            span: 3,
            media: {
              src: `${DIR}/bento-icons.svg`,
              alt: t(
                "Twelve icons: home, lessons, playlist, roadmap, streak, gem, heart, bell, search, play, lock and check",
                "On iki ikon: anasayfa, dersler, çalma listesi, yol haritası, seri, elmas, kalp, zil, arama, oynat, kilit ve onay",
              ),
              ratio: "232 / 172",
            },
          },
          {
            type: "media",
            label: t("Components", "Bileşenler"),
            span: 6,
            media: {
              src: `${DIR}/bento-parts.png`,
              alt: t(
                "Eight components from the app: countdown, streak card, programme card, result tiles, unit row, day header, task card and buttons",
                "Uygulamadan sekiz bileşen: geri sayım, seri kartı, program kartı, sonuç kutuları, ünite satırı, gün başlığı, görev kartı ve butonlar",
              ),
              ratio: "435 / 389",
            },
          },
          {
            type: "theme",
            label: t("Theme", "Tema"),
            span: 6,
            panels: [
              { label: t("Light", "Açık"), field: APP_BG_LIGHT, media: { src: `${DIR}/roadmap.png`, alt: t("Roadmap in the light theme", "Açık temada yol haritası"), ratio: PHONE_RATIO } },
              { label: t("Dark", "Koyu"), field: APP_BG_DARK, dark: true, media: { src: `${DIR}/roadmap-dark.png`, alt: t("Roadmap in the dark theme", "Koyu temada yol haritası"), ratio: PHONE_RATIO } },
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
    title: t("Four decisions, four reasons.", "Dört karar, dört gerekçe."),
    blocks: [
      {
        kind: "cards",
        numbered: true,
        items: {
          en: [
            {
              title: "Dark text on yellow",
              body: "White text on yellow gives ~1.9:1 contrast, dark text 9:1. Primary buttons use dark text.",
            },
            {
              title: "Days, not levels",
              body: "An exam has a date. Each point on the Roadmap is a calendar day.",
            },
            {
              title: "No skipping mock exams",
              body: "A mock exam is a measurement; skipping it would mislead. Missing one doesn’t lock the path.",
            },
            {
              title: "One accent colour, fixed meanings",
              body: "Yellow for actions and progress; purple for gems; red for lives and irreversible actions; green for done.",
            },
          ],
          tr: [
            {
              title: "Sarı üzerinde koyu metin",
              body: "Sarı üzerinde beyaz metin ~1,9:1, koyu metin 9:1 kontrast veriyor. Ana butonlarda koyu metin.",
            },
            {
              title: "Seviye değil, gün",
              body: "Sınavın bir tarihi var. Yol Haritası’ndaki her nokta bir takvim günü.",
            },
            {
              title: "Deneme elmasla geçilmez",
              body: "Deneme bir ölçüm; geçilirse sonuç yanıltır. Yapılmasa da yol kilitlenmiyor.",
            },
            {
              title: "Tek vurgu rengi, sabit anlamlar",
              body: "Sarı aksiyon ve ilerleme; mor elmas; kırmızı can ve geri alınamayan işlemler; yeşil tamamlanan.",
            },
          ],
        },
      },
    ],
  },
  {
    type: "iterations",
    tone: "paper",
    tag: t("Iteration", "İterasyon"),
    title: t("The streak card: three versions, one counter.", "Seri kartı: üç sürüm, tek sayaç."),
    lead: t(
      "On Home, just under the exam countdown.",
      "Anasayfada, sınav geri sayımının hemen altında.",
    ),
    blocks: [
      {
        kind: "versions",
        boxed: true,
        items: [
          {
            label: t("v1", "v1"),
            media: streakCard("streak-v1", t("Streak card, first version", "Seri kartı, ilk sürüm")),
            note: t("A neutral header and two numbers side by side.", "Nötr başlık, yan yana iki rakam."),
          },
          {
            label: t("v2", "v2"),
            media: streakCard("streak-v2", t("Streak card, second version", "Seri kartı, ikinci sürüm")),
            note: t("The brand colour moved into the header.", "Başlık marka rengine geçti."),
          },
          {
            label: t("Final", "Son"),
            media: streakCard("streak-v3", t("Streak card, final version", "Seri kartı, son sürüm")),
            note: t("A sentence and a single counter replaced the numbers.", "Rakamların yerini bir cümle ve tek sayaç aldı."),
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
    title: t("21 flows, 191 screens.", "21 akış, 191 ekran."),
    lead: t(
      "The largest flow is the Roadmap at 25 screens. Empty, loading, offline and completed states included.",
      "En büyük akış 25 ekranla Yol Haritası. Boş, yükleniyor, bağlantı yok ve tamamlandı durumları dahil.",
    ),
    blocks: [
      {
        kind: "media",
        items: [
          {
            src: `${DIR}/canvas.png`,
            alt: t("The Home and Lessons flows on the light-theme canvas", "Açık tema tuvalinde Anasayfa ve Dersler akışları"),
            ratio: "5200 / 1700",
            frame: "none",
            pan: true,
          },
        ],
      },
    ],
  },
];

export const TOVIVU: Project = {
  slug: "tovivu",
  title: t("Tovivu", "Tovivu"),
  company: "Freelance",
  industry: "education",
  platforms: { en: ["Mobile", "Tablet"], tr: ["Mobil", "Tablet"] },
  role: t("Product Designer · freelance", "Ürün Tasarımcısı · serbest"),
  scope: t("Mobile UI and design system", "Mobil arayüz ve tasarım sistemi"),
  tools: ["Figma"],
  summary: t(
    "Video lessons, a daily plan and a study habit in one app, for students preparing for Turkey’s central exams.",
    "Sınava hazırlanan öğrenci için video dersler, günlük plan ve çalışma alışkanlığı tek uygulamada.",
  ),
  seo: {
    title: t("Tovivu — Exam Prep App UX/UI Case Study", "Tovivu — Sınav Uygulaması UX Vaka Çalışması"),
    description: t(
      "Exam-prep app UX/UI case study: onboarding, a daily roadmap, playlist-style lessons and a token-based design system across 191 screens in light and dark.",
      "Sınav hazırlık uygulaması UX/UI vaka çalışması: kurulum, günlük yol haritası, çalma listesi mantığında dersler ve 191 ekranlık token tabanlı tasarım sistemi.",
    ),
  },
  glance: {
    challenge: t(
      "The content was there. The interface has two jobs: bring students back tomorrow and show them where to start today.",
      "İçerik vardı. Arayüzün iki işi var: öğrenciyi yarın geri getirmek ve bugün nereden başlayacağını göstermek.",
    ),
    approach: t(
      "Two familiar interaction models in one interface: lessons that play like a playlist and a daily path that progresses like a game, on one token-based system.",
      "İki tanıdık etkileşim modeli tek arayüzde: çalma listesi gibi akan dersler ve oyun gibi ilerleyen günlük bir yol, aynı token tabanlı sistem üzerinde.",
    ),
    outcome: t(
      "191 screens across 21 flows, each in light and dark, backed by a library of about 116 components.",
      "21 akışta 191 ekran, her biri açık ve koyu temada; arkasında yaklaşık 116 bileşenlik bir kütüphane var.",
    ),
  },
  layout: "bands",
  theme: { brand: "#27406B", brandInk: "#ffffff", accent: "#EAB308", accentInk: "#0a0a0a" },
  live: { href: "https://apps.apple.com/tr/app/tovivu/id6477754512", label: { en: "View on the App Store", tr: "App Store’da görüntüleyin" } },
  stats: [
    { value: "191", label: t("phone screens", "telefon ekranı") },
    { value: "21", label: t("flows", "akış") },
    { value: "2", label: t("themes · light and dark", "tema · açık ve koyu") },
    { value: "~116", label: t("components", "bileşen") },
  ],
  heroArt: {
    src: HERO_COVER,
    alt: t("Two iPhones: the home screen in front, the completion summary behind it", "İki iPhone: önde anasayfa, arkasında tamamlama özeti"),
    ratio: HERO_COVER_RATIO,
  },
  overview: {
    statement: t("Exam prep, topic by topic.", "Sınav hazırlığı, konu konu."),
    media: {
      src: `${DIR}/overview-pocket.jpg`,
      alt: t("A phone with the Tovivu logo on its screen, tucked into a jeans pocket", "Ekranında Tovivu logosu olan, kot pantolonun cebine yerleştirilmiş bir telefon"),
      ratio: "560 / 420",
    },
  },
  sections: SECTIONS,
  tags: { en: ["Education", "Mobile", "Design system"], tr: ["Eğitim", "Mobil", "Tasarım sistemi"] },
  // the approved cover is drawn in Figma (the app's home screen in a flat dark phone frame, over faint grid paper, on the app's yellow) and shown as an image
  cover: {
    field: "#EAB308",
    ink: "#181B25",
    motif: "roadmap",
    subtitle: same("Online Education App"),
    src: `${DIR}/cover-v5.png`,
    wideSrc: `${DIR}/cover-wide-v5.png`,
    titled: true,
    alt: t("Tovivu: the app’s home screen on a phone, over faint grid paper", "Tovivu: soluk kareli kâğıt zemin üzerinde, telefonda uygulamanın ana ekranı"),
  },
};
