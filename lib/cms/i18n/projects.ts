/* ============================================================
   Strings of "Projeler": the project list and the project editor.
   PROJECTS follows the panel language. FIELD_LABELS name the site
   content itself, so each language column is always labelled in
   its own language, whatever the panel language is.
   ============================================================ */
import type { BandTone } from "@/lib/case-study/types";
import type { CmsLocale } from "@/lib/cms/schema";
import { fieldMessage, type CommonStrings } from "./common";
import type { Strings } from "./index";

type PerLocale<T> = Record<CmsLocale, T>;

export interface ProjectsStrings {
  list: {
    title: string;
    description: string;
    add: string;
    filters: { status: string; all: string; published: string; archived: string; search: string; searchLabel: string; industry: string; allIndustries: string };
    columns: { order: string; project: string; industry: string; languages: string; status: string; updated: string; actions: string };
    featured: string;
    hint: string;
    hintFiltered: string;
    range: string;
    pagination: { label: string; previous: string; next: string; page: string };
    dragHandle: string;
    editLabel: string;
    menuLabel: string;
    menu: { edit: string; archive: string; publish: string; delete: string; setPassword: string; changePassword: string; removePassword: string };
    empty: { title: string; text: string; clear: string };
    none: { title: string; text: string };
    toast: { reordered: string; archived: string; published: string; deleted: string };
    /** `lockedNote` is added to the text when the project has a password. */
    deleteDialog: { title: string; text: string; lockedNote: string; confirm: string };
  };
  /** The password on a project's case study: the card on the "Genel" tab and the lock mark in the list. */
  password: {
    title: string;
    /** Mark of a locked project in the list. */
    locked: string;
    lockedSince: string;
    stateLocked: string;
    stateOpen: string;
    field: string;
    fieldNew: string;
    hint: string;
    show: string;
    hide: string;
    save: string;
    change: string;
    remove: string;
    noteImmediate: string;
    noteForgotten: string;
    saved: string;
    changed: string;
    removed: string;
    removeDialog: { title: string; text: string; confirm: string };
  };
  create: {
    title: string;
    description: string;
    titleTr: string;
    titleEn: string;
    slug: string;
    slugHint: string;
    industry: string;
    company: string;
    submit: string;
    created: string;
  };
  /** Messages for the field error keys only projects use. The password ones take {min} and {max}. */
  errors: { slugTaken: string; passwordTooShort: string; passwordTooLong: string; https: string };
  editor: {
    breadcrumb: string;
    lastSaved: string;
    saved: string;
    leave: { title: string; text: string; confirm: string; stay: string };
    tabsLabel: string;
    tabs: { general: string; case: string; cover: string; seo: string };
    general: {
      basics: string;
      slug: string;
      slugHint: string;
      company: string;
      industry: string;
      status: string;
      statusPublished: string;
      statusArchived: string;
      texts: string;
      lists: string;
      caseFacts: string;
      caseFactsHint: string;
      liveHref: string;
      liveHrefHint: string;
      liveHrefPlaceholder: string;
      tools: string;
      toolsHint: string;
      toolsPlaceholder: string;
      toolsAdd: string;
      toolsRemove: string;
      people: string;
      peopleHint: string;
      stats: string;
      statsHint: string;
    };
    case: {
      sections: string;
      count: string;
      countLayout: string;
      add: string;
      open: string;
      hidden: string;
      dragHandle: string;
      empty: { title: string; text: string };
      duplicate: string;
      delete: string;
      deleteDialog: { title: string; text: string; confirm: string };
      look: string;
      tone: string;
      toneDefault: string;
      tones: Record<BandTone, string>;
      asideSide: string;
      sides: { end: string; start: string };
      visible: string;
      aside: string;
      asideNone: string;
      choose: string;
      overviewNote: string;
      overviewImage: string;
      diagram: string;
      diagramHint: string;
    };
    cover: {
      title: string;
      ratios: string;
      standard: string;
      standardUse: string;
      wide: string;
      wideUse: string;
      none: string;
      drawn: string;
      preview: string;
      info: string;
      titled: string;
      titledHint: string;
      alt: string;
      altHint: string;
      hero: string;
      heroUse: string;
      heroNone: string;
      heroHint: string;
    };
    /** The colours of the bands layout. */
    theme: {
      title: string;
      use: string;
      hint: string;
      brand: string;
      brandUse: string;
      accent: string;
      accentUse: string;
      primary: string;
      primaryUse: string;
      primarySwitch: string;
      surface: string;
      ink: string;
      sample: string;
      contrast: string;
      lowContrast: string;
      none: string;
      start: string;
    };
    seo: {
      search: string;
      preview: string;
      previewLang: string;
      previewNote: string;
      emptyTitle: string;
      emptyDescription: string;
      glance: string;
      glanceHint: string;
    };
    picker: {
      title: string;
      clipTitle: string;
      description: string;
      empty: { title: string; clipTitle: string; text: string };
      openMedia: string;
      refresh: string;
      select: string;
      current: string;
    };
  };
}

export const PROJECTS: Strings<ProjectsStrings> = {
  tr: {
    list: {
      title: "Projeler",
      description: "Anasayfadaki seçili işler ve vaka çalışmaları.",
      add: "Proje ekle",
      filters: {
        status: "Duruma göre süz",
        all: "Tümü",
        published: "Yayında",
        archived: "Arşiv",
        search: "Proje adı ya da slug ara…",
        searchLabel: "Projelerde ara",
        industry: "Sektöre göre süz",
        allIndustries: "Tüm sektörler",
      },
      columns: { order: "Sıra", project: "Proje", industry: "Sektör", languages: "Diller", status: "Durum", updated: "Son güncelleme", actions: "İşlemler" },
      featured: "Öne çıkan",
      hint: "En üstteki proje anasayfada geniş kapakla öne çıkar; sırayı değiştirmek için satırı tutamağından sürükle. Turuncu dil rozeti, o dilde boş alan olduğunu gösterir.",
      hintFiltered: "Sırayı değiştirmek için önce aramayı ve filtreleri temizle. Turuncu dil rozeti, o dilde boş alan olduğunu gösterir.",
      range: "{total} projeden {from}–{to} arası gösteriliyor",
      pagination: { label: "Sayfalar", previous: "Önceki sayfa", next: "Sonraki sayfa", page: "{page}. sayfa" },
      dragHandle: "{title}: sırayı değiştirmek için sürükle",
      editLabel: "{title} projesini düzenle",
      menuLabel: "{title}: diğer işlemler",
      menu: {
        edit: "Düzenle",
        archive: "Arşive al",
        publish: "Yeniden yayınla",
        delete: "Sil",
        setPassword: "Şifre koy",
        changePassword: "Şifreyi değiştir",
        removePassword: "Şifreyi kaldır",
      },
      empty: { title: "Eşleşen proje yok", text: "Aramayı ya da filtreleri değiştir.", clear: "Filtreleri temizle" },
      none: { title: "Henüz proje yok", text: "İlk projeni ekle; hazır olunca yayınlarsın." },
      toast: { reordered: "Sıra güncellendi.", archived: "{title} arşive alındı.", published: "{title} yeniden yayında.", deleted: "{title} silindi." },
      deleteDialog: {
        title: "{title} silinsin mi?",
        text: "Proje, bölümleri ve çevirileriyle birlikte silinir. Bu işlem geri alınamaz. Görseller Medya sayfasında kalır.",
        lockedNote: "Proje sitede yayındaysa, “Değişiklikleri yayınla”ya basana kadar sitede şifreli olarak kalır; yayınlayınca şifresiyle birlikte kalkar.",
        confirm: "Projeyi sil",
      },
    },
    password: {
      title: "Şifre koruması",
      locked: "Şifreli",
      lockedSince: "Şifreli · son değişiklik {date}",
      stateLocked: "Bu proje şifreyle korunuyor · son değişiklik {date}",
      stateOpen: "Bu projede şifre yok; vaka çalışmasını herkes açabilir.",
      field: "Şifre",
      fieldNew: "Yeni şifre",
      hint: "En az {min} karakter. Ziyaretçi, vaka çalışmasını açmak için bu şifreyi yazar.",
      show: "Şifreyi göster",
      hide: "Şifreyi gizle",
      save: "Şifreyi kaydet",
      change: "Şifreyi değiştir",
      remove: "Şifreyi kaldır",
      noteImmediate: "Şifre, kaydedince hemen geçerli olur; “Değişiklikleri yayınla”yı beklemez.",
      noteForgotten: "Panel şifreyi saklamaz: unutursan yenisini koyarsın, eski şifreyle girmiş ziyaretçiler de yeni şifreyi yazar.",
      saved: "Şifre kaydedildi. Proje artık kilitli.",
      changed: "Şifre değiştirildi. Eski şifre artık açmıyor.",
      removed: "Şifre kaldırıldı. Proje herkese açık.",
      removeDialog: {
        title: "{title} projesinin şifresi kaldırılsın mı?",
        text: "Vaka çalışması herkese açılır; ziyaretçiden şifre istenmez. Bu hemen geçerli olur. İstersen sonra yeni bir şifre koyarsın.",
        confirm: "Şifreyi kaldır",
      },
    },
    create: {
      title: "Proje ekle",
      description: "Proje arşivde açılır. İçeriğini doldurunca yayınlarsın.",
      titleTr: "Proje adı (Türkçe)",
      titleEn: "Proje adı (İngilizce)",
      slug: "Slug",
      slugHint: "Projenin adresi: /work/{slug}",
      industry: "Sektör",
      company: "Şirket",
      submit: "Projeyi oluştur",
      created: "Proje eklendi. Şimdi içeriğini doldur.",
    },
    errors: {
      slugTaken: "Bu slug başka bir projede kullanılıyor. Farklı bir slug yaz.",
      passwordTooShort: "Şifre çok kısa. En az {min} karakter yaz.",
      passwordTooLong: "Şifre çok uzun. En fazla {max} karakter yaz.",
      https: "https:// ile başlayan, boşluk içermeyen bir adres gir.",
    },
    editor: {
      breadcrumb: "Sayfa yolu",
      lastSaved: "Son kayıt: {date}",
      saved: "Proje kaydedildi.",
      leave: {
        title: "Kaydedilmemiş değişiklik var",
        text: "Sayfadan ayrılırsan bu projede yaptığın değişiklikler kaybolur.",
        confirm: "Kaydetmeden ayrıl",
        stay: "Düzenlemeye dön",
      },
      tabsLabel: "Proje düzenleyici sekmeleri",
      tabs: { general: "Genel", case: "Vaka çalışması", cover: "Kapak", seo: "SEO" },
      general: {
        basics: "Temel bilgiler",
        slug: "Slug",
        slugHint: "Projenin adresi: /work/{slug}. Değiştirirsen eski bağlantılar çalışmaz.",
        company: "Şirket",
        industry: "Sektör",
        status: "Sitede yayınla",
        statusPublished: "Proje yayında; sitede görünüyor.",
        statusArchived: "Proje arşivde; sitede görünmüyor.",
        texts: "Metinler",
        lists: "Platformlar ve etiketler",
        caseFacts: "Vaka sayfasının başı",
        caseFactsHint: "Vaka çalışmasının üst bölümünde, proje adının yanında görünen bilgiler.",
        liveHref: "Canlı ürün linki",
        liveHrefHint: "App Store sayfası ya da web sitesi. Adresi ve buton metnini silersen buton kalkar.",
        liveHrefPlaceholder: "https://",
        tools: "Araçlar",
        toolsHint: "Sitede “Figma · FigJam” gibi yan yana yazılır.",
        toolsPlaceholder: "Örnek: Figma",
        toolsAdd: "Araç ekle",
        toolsRemove: "{name} aracını kaldır",
        people: "Ekipteki kişiler",
        peopleHint: "Ekip satırının altında isim etiketleri olarak görünür. Profil linki eklersen etiket o sayfayı yeni sekmede açar.",
        stats: "Rakamlar",
        statsHint: "Vaka sayfasında başlığın hemen altındaki şerit. En fazla 4 rakam; sayı olan değerler ekrana gelince sayarak artar. Hepsini silersen şerit kalkar.",
      },
      case: {
        sections: "Bölümler",
        count: "{count} bölüm",
        countLayout: "{count} bölüm · {layout} düzeni",
        add: "Bölüm ekle",
        open: "{number}. bölüm: {name}",
        hidden: "Sitede gizli",
        dragHandle: "{name}: sırayı değiştirmek için sürükle",
        empty: { title: "Henüz bölüm yok", text: "Vaka çalışmasını kurmak için ilk bölümü ekle." },
        duplicate: "Bölümü çoğalt",
        delete: "Bölümü sil",
        deleteDialog: {
          title: "Bölüm silinsin mi?",
          text: "“{name}” bölümü içerik bloklarıyla birlikte kaldırılır. Kaydet’e basana kadar site değişmez.",
          confirm: "Bölümü sil",
        },
        look: "Görünüm ve görsel",
        tone: "Zemin",
        toneDefault: "Varsayılan · sayfa zemini",
        tones: {
          paper: "Sayfa zemini · paper",
          surface: "Beyaz panel · surface",
          mist: "Gri panel · mist",
          ink: "Koyu panel · ink",
          brand: "Marka rengi · brand",
          accent: "Vurgu rengi · accent",
        },
        asideSide: "Görsel konumu",
        sides: { end: "Sağda", start: "Solda" },
        visible: "Bölümü sitede göster",
        aside: "Yan görsel",
        asideNone: "Görsel seçilmedi",
        choose: "Görsel seç",
        overviewNote:
          "Bu bölüm sitede “Genel bakış” bandında görünür: büyük başlık, giriş metni, yanında görsel ve aşağıdaki Liste bloğundan gelen çipler. “Overview” etiketi sabittir. Başlığı boş bırakırsan bant SEO sekmesindeki Zorluk metnini ve Yaklaşım / Sonuç kartlarını gösterir.",
        overviewImage: "Genel bakış görseli",
        diagram: "Çizim",
        diagramHint: "Bölümün yanında görsel yerine kodla çizilen şema. Metinlerini buradan değiştirebilirsin; şemanın biçimi kodda kalır.",
      },
      cover: {
        title: "Kapak görselleri",
        ratios: "Standart 4:3 · Geniş 21:9",
        standard: "Standart kapak",
        standardUse: "Proje kartı",
        wide: "Geniş kapak",
        wideUse: "Öne çıkan proje kartı",
        none: "Görsel seçilmedi",
        drawn: "Görsel eklenene kadar kapak kodla çizilir.",
        preview: "{name} önizlemesi",
        info: "En üstteki proje anasayfada geniş kapakla, diğer projeler standart kapakla gösterilir. Telefonda öne çıkan proje de standart kapağı kullanır.",
        titled: "Görselde proje adı yazıyor",
        titledHint: "Açıksa anasayfadaki kart, proje adını görselin altına ikinci kez yazmaz.",
        alt: "Kapak görselinin alternatif metni",
        altHint: "Ekran okuyucular kapak görselini bu metinle okur. Boş bırakırsan proje adı okunur.",
        hero: "Vaka sayfası görseli",
        heroUse: "Vaka sayfasının başı, proje adının yanı",
        heroNone: "Görsel seçilmedi; başlık tüm genişliğe yayılır.",
        heroHint: "Şeffaf zeminli cihaz görseli (PNG) en iyi sonucu verir.",
      },
      theme: {
        title: "Vaka sayfası renkleri",
        use: "Vaka sayfasının bantları ve butonları",
        hint: "Renkleri #RRGGBB biçiminde yaz ya da renk kutusundan seç. Değişiklik kaydedip yayınladığında sitede görünür.",
        brand: "Ana renk",
        brandUse: "Sayfanın başı ve koyu bantlar",
        accent: "Vurgu rengi",
        accentUse: "Vurgu bantları ve küçük işaretler",
        primary: "Buton rengi",
        primaryUse: "Canlı ürün linkinin butonu",
        primarySwitch: "Butonda vurgu renginden farklı bir renk kullan",
        surface: "Zemin",
        ink: "Üstündeki yazı",
        sample: "Örnek yazı",
        contrast: "Kontrast {ratio}:1, yazı rahat okunur.",
        lowContrast: "Kontrast {ratio}:1. Küçük yazılar okunmayabilir; 4.5:1 ve üstü önerilir.",
        none: "Bu projenin kendi renkleri yok. Sayfa kapak renklerini kullanıyor.",
        start: "Renkleri düzenle",
      },
      seo: {
        search: "Arama sonucu metinleri",
        preview: "Arama sonucu önizlemesi",
        previewLang: "Önizleme dili",
        previewNote: "Yaklaşık görünüm. Arama motoru uzun metni kısaltabilir.",
        emptyTitle: "Sayfa başlığı henüz yazılmadı",
        emptyDescription: "Açıklama henüz yazılmadı.",
        glance: "Bir bakışta",
        glanceHint: "Kapaktan hemen sonra gösterilen üç kısa yanıt.",
      },
      picker: {
        title: "Görsel seç",
        clipTitle: "Video seç",
        description: "Bu projenin dosyaları listelenir. Yeni dosyayı Medya sayfasından yükle.",
        empty: { title: "Bu projede görsel yok", clipTitle: "Bu projede video yok", text: "Medya sayfasından dosya yükle, sonra listeyi yenile." },
        openMedia: "Medya sayfasını aç",
        refresh: "Listeyi yenile",
        select: "{name} dosyasını seç",
        current: "Seçili",
      },
    },
  },
  en: {
    list: {
      title: "Projects",
      description: "The selected work and case studies on the home page.",
      add: "Add project",
      filters: {
        status: "Filter by status",
        all: "All",
        published: "Published",
        archived: "Archived",
        search: "Search by project name or slug…",
        searchLabel: "Search projects",
        industry: "Filter by industry",
        allIndustries: "All industries",
      },
      columns: { order: "Order", project: "Project", industry: "Industry", languages: "Languages", status: "Status", updated: "Last updated", actions: "Actions" },
      featured: "Featured",
      hint: "The top project is featured on the home page with the wide cover; drag a row by its handle to change the order. An orange language badge means that language has empty fields.",
      hintFiltered: "Clear the search and the filters to change the order. An orange language badge means that language has empty fields.",
      range: "Showing {from}–{to} of {total} projects",
      pagination: { label: "Pages", previous: "Previous page", next: "Next page", page: "Page {page}" },
      dragHandle: "{title}: drag to reorder",
      editLabel: "Edit {title}",
      menuLabel: "{title}: more actions",
      menu: {
        edit: "Edit",
        archive: "Archive",
        publish: "Publish again",
        delete: "Delete",
        setPassword: "Set password",
        changePassword: "Change password",
        removePassword: "Remove password",
      },
      empty: { title: "No matching projects", text: "Change the search or the filters.", clear: "Clear filters" },
      none: { title: "No projects yet", text: "Add your first project; publish it when it is ready." },
      toast: { reordered: "Order updated.", archived: "{title} was archived.", published: "{title} is published again.", deleted: "{title} was deleted." },
      deleteDialog: {
        title: "Delete {title}?",
        text: "The project is deleted with its sections and translations. This can't be undone. Its images stay on the Media page.",
        lockedNote: "If the project is live on the site, it stays there, still locked, until you press “Publish changes”; publishing removes it together with its password.",
        confirm: "Delete project",
      },
    },
    password: {
      title: "Password protection",
      locked: "Locked",
      lockedSince: "Locked · last changed {date}",
      stateLocked: "This project is protected by a password · last changed {date}",
      stateOpen: "This project has no password; anyone can open the case study.",
      field: "Password",
      fieldNew: "New password",
      hint: "At least {min} characters. Visitors type this password to open the case study.",
      show: "Show password",
      hide: "Hide password",
      save: "Save password",
      change: "Change password",
      remove: "Remove password",
      noteImmediate: "The password applies as soon as you save it; it does not wait for “Publish changes”.",
      noteForgotten: "The panel does not keep the password: if you forget it, set a new one, and visitors who got in with the old password type the new one too.",
      saved: "Password saved. The project is now locked.",
      changed: "Password changed. The old password no longer works.",
      removed: "Password removed. The project is open to everyone.",
      removeDialog: {
        title: "Remove the password of {title}?",
        text: "The case study opens to everyone; visitors are not asked for a password. This applies at once. You can set a new password later.",
        confirm: "Remove password",
      },
    },
    create: {
      title: "Add project",
      description: "The project starts in the archive. Publish it once its content is ready.",
      titleTr: "Project name (Turkish)",
      titleEn: "Project name (English)",
      slug: "Slug",
      slugHint: "The project's address: /work/{slug}",
      industry: "Industry",
      company: "Company",
      submit: "Create project",
      created: "Project added. Now fill in its content.",
    },
    errors: {
      slugTaken: "Another project already uses this slug. Type a different one.",
      passwordTooShort: "The password is too short. Type at least {min} characters.",
      passwordTooLong: "The password is too long. Type at most {max} characters.",
      https: "Enter an address that starts with https:// and has no spaces.",
    },
    editor: {
      breadcrumb: "Breadcrumb",
      lastSaved: "Last saved: {date}",
      saved: "Project saved.",
      leave: {
        title: "You have unsaved changes",
        text: "If you leave this page, the changes you made to this project are lost.",
        confirm: "Leave without saving",
        stay: "Keep editing",
      },
      tabsLabel: "Project editor tabs",
      tabs: { general: "General", case: "Case study", cover: "Cover", seo: "SEO" },
      general: {
        basics: "Basics",
        slug: "Slug",
        slugHint: "The project's address: /work/{slug}. If you change it, old links stop working.",
        company: "Company",
        industry: "Industry",
        status: "Publish on the site",
        statusPublished: "The project is published and visible on the site.",
        statusArchived: "The project is archived and hidden on the site.",
        texts: "Copy",
        lists: "Platforms and tags",
        caseFacts: "Case study header",
        caseFactsHint: "The facts shown at the top of the case study, beside the project name.",
        liveHref: "Live product link",
        liveHrefHint: "The App Store page or the website. Clear the address and the button text to remove the button.",
        liveHrefPlaceholder: "https://",
        tools: "Tools",
        toolsHint: "Shown side by side on the site, as in “Figma · FigJam”.",
        toolsPlaceholder: "Example: Figma",
        toolsAdd: "Add tool",
        toolsRemove: "Remove tool {name}",
        people: "People on the team",
        peopleHint: "Shown as name tags under the team row. With a profile link the tag opens that page in a new tab.",
        stats: "Figures",
        statsHint: "The strip right under the case study's header. Up to 4 figures; numeric values count up when they come into view. Delete them all to drop the strip.",
      },
      case: {
        sections: "Sections",
        count: "{count} sections",
        countLayout: "{count} sections · {layout} layout",
        add: "Add section",
        open: "Section {number}: {name}",
        hidden: "Hidden on the site",
        dragHandle: "{name}: drag to reorder",
        empty: { title: "No sections yet", text: "Add the first section to build the case study." },
        duplicate: "Duplicate section",
        delete: "Delete section",
        deleteDialog: {
          title: "Delete this section?",
          text: "“{name}” is removed with its content blocks. The site does not change until you press Save.",
          confirm: "Delete section",
        },
        look: "Look and image",
        tone: "Background",
        toneDefault: "Default · page background",
        tones: {
          paper: "Page background · paper",
          surface: "White panel · surface",
          mist: "Grey panel · mist",
          ink: "Dark panel · ink",
          brand: "Brand colour · brand",
          accent: "Accent colour · accent",
        },
        asideSide: "Image position",
        sides: { end: "Right", start: "Left" },
        visible: "Show this section on the site",
        aside: "Side image",
        asideNone: "No image selected",
        choose: "Choose image",
        overviewNote:
          "On the site this section is the “Overview” band: the big heading, the lead, an image beside them and the chips from the list block below. The “Overview” label is fixed. With no heading, the band shows the Challenge text from the SEO tab and the Approach / Outcome cards.",
        overviewImage: "Overview image",
        diagram: "Diagram",
        diagramHint: "A chart drawn in code beside the section instead of an image. Its copy can change here; its shape stays in code.",
      },
      cover: {
        title: "Cover images",
        ratios: "Standard 4:3 · Wide 21:9",
        standard: "Standard cover",
        standardUse: "Project card",
        wide: "Wide cover",
        wideUse: "Featured project card",
        none: "No image selected",
        drawn: "Until an image is added, the cover is drawn in code.",
        preview: "{name} preview",
        info: "The top project is shown on the home page with the wide cover, the others with the standard cover. On phones the featured project uses the standard cover too.",
        titled: "The image shows the project name",
        titledHint: "When on, the home-page card does not print the name a second time under the image.",
        alt: "Alt text of the cover image",
        altHint: "Screen readers read the cover image with this text. Left empty, they read the project name.",
        hero: "Case study image",
        heroUse: "Top of the case study, beside the project name",
        heroNone: "No image selected; the title takes the full width.",
        heroHint: "A device render on a transparent background (PNG) works best.",
      },
      theme: {
        title: "Case study colours",
        use: "Bands and buttons of the case study",
        hint: "Type colours as #RRGGBB or pick them from the swatch. They show on the site once you save and publish.",
        brand: "Main colour",
        brandUse: "Top of the page and dark bands",
        accent: "Accent colour",
        accentUse: "Accent bands and small marks",
        primary: "Button colour",
        primaryUse: "Button of the live product link",
        primarySwitch: "Use a different colour than the accent for the button",
        surface: "Background",
        ink: "Text on it",
        sample: "Sample text",
        contrast: "Contrast {ratio}:1, text reads well.",
        lowContrast: "Contrast {ratio}:1. Small text may be hard to read; 4.5:1 or more is recommended.",
        none: "This project has no colours of its own. The page uses the cover colours.",
        start: "Edit colours",
      },
      seo: {
        search: "Search result copy",
        preview: "Search result preview",
        previewLang: "Preview language",
        previewNote: "An approximate view. Search engines may shorten long text.",
        emptyTitle: "No page title yet",
        emptyDescription: "No description yet.",
        glance: "At a glance",
        glanceHint: "Three short answers shown right after the cover.",
      },
      picker: {
        title: "Choose image",
        clipTitle: "Choose video",
        description: "This project's files are listed. Upload new files on the Media page.",
        empty: { title: "This project has no images", clipTitle: "This project has no videos", text: "Upload a file on the Media page, then refresh the list." },
        openMedia: "Open the Media page",
        refresh: "Refresh list",
        select: "Choose {name}",
        current: "Selected",
      },
    },
  },
};

/** The message for a field error of a project: the project's own keys first, then the shared ones. */
export function projectFieldMessage(common: CommonStrings, strings: ProjectsStrings, key: string | undefined): string | undefined {
  if (!key) return undefined;
  const own = strings.errors as Record<string, string>;
  return own[key] ?? fieldMessage(common, key);
}

/** Labels of the content fields, one per content language. */
export const FIELD_LABELS = {
  title: { tr: "Proje adı", en: "Project name" },
  period: { tr: "Dönem", en: "Period" },
  role: { tr: "Rol", en: "Role" },
  team: { tr: "Ekip", en: "Team" },
  scope: { tr: "Kapsam", en: "Scope" },
  overviewStatement: { tr: "Genel bakış başlığı", en: "Overview heading" },
  overviewStatementMuted: { tr: "Genel bakış başlığı · soluk kısım", en: "Overview heading · muted part" },
  liveLabel: { tr: "Buton metni", en: "Button text" },
  note: { tr: "Not", en: "Note" },
  summary: { tr: "Özet", en: "Summary" },
  platforms: { tr: "Platformlar", en: "Platforms" },
  tags: { tr: "Etiketler", en: "Tags" },
  sectionTag: { tr: "Etiket", en: "Tag" },
  sectionTitle: { tr: "Başlık", en: "Heading" },
  sectionTitleMuted: { tr: "Başlık · soluk kısım", en: "Heading · muted part" },
  sectionLead: { tr: "Giriş metni", en: "Lead" },
  chips: { tr: "Çipler", en: "Chips" },
  sectionNote: { tr: "Alt not", en: "Footnote" },
  alt: { tr: "Alternatif metin", en: "Alt text" },
  seoTitle: { tr: "Sayfa başlığı", en: "Page title" },
  seoDescription: { tr: "Açıklama", en: "Description" },
  challenge: { tr: "Zorluk", en: "Challenge" },
  approach: { tr: "Yaklaşım", en: "Approach" },
  outcome: { tr: "Sonuç", en: "Outcome" },
} as const satisfies Record<string, PerLocale<string>>;

export const FIELD_HINTS = {
  period: { tr: "Örnek: 2024 – 2025. Boş bırakabilirsin.", en: "Example: 2024 – 2025. You can leave it empty." },
  scope: {
    tr: "İşin neyi kapsadığı, örnek: Mobil arayüz ve tasarım sistemi. Doluysa şirket adının yerine yazılır.",
    en: "What the work covered, e.g. Mobile UI and design system. When set, it is shown in place of the company.",
  },
  liveLabel: { tr: "Örnek: App Store’da görüntüleyin", en: "Example: View on the App Store" },
  note: { tr: "Kısa bir not, örnek: Ekranlar gizlilik anlaşması gereği yeniden çizildi.", en: "A short note, e.g. Screens are recreated under NDA." },
  summary: { tr: "Tek cümle: ürün ne ve sen ne yaptın.", en: "One sentence: what the product is and what you did." },
  sectionTitleMuted: { tr: "Başlığın ikinci yarısı; sitede soluk tonla yazılır.", en: "Second half of the heading, set in a muted tone." },
  sectionNote: {
    tr: "Bölümün en altında küçük puntoyla yazılır, örnek: bir rakamın kaynağı. Boş bırakabilirsin.",
    en: "Set in small print at the bottom of the section, e.g. the source of a figure. You can leave it empty.",
  },
  alt: { tr: "Görseli göremeyen biri için ne gösterdiğini yaz.", en: "Describe what the image shows for someone who can't see it." },
  seoTitle: { tr: "Sonuna site adı kendiliğinden eklenir.", en: "The site name is added at the end automatically." },
} as const satisfies Record<string, PerLocale<string>>;

/** Accessible names of the add and remove buttons of chip lists, per content language. */
export const LIST_LABELS = {
  platforms: {
    add: { tr: "Platform ekle", en: "Add platform" },
    remove: { tr: (value: string) => `${value} platformunu kaldır`, en: (value: string) => `Remove platform ${value}` },
  },
  tags: {
    add: { tr: "Etiket ekle", en: "Add tag" },
    remove: { tr: (value: string) => `${value} etiketini kaldır`, en: (value: string) => `Remove tag ${value}` },
  },
  chips: {
    add: { tr: "Çip ekle", en: "Add chip" },
    remove: { tr: (value: string) => `${value} çipini kaldır`, en: (value: string) => `Remove chip ${value}` },
  },
} as const satisfies Record<string, { add: PerLocale<string>; remove: PerLocale<(value: string) => string> }>;
