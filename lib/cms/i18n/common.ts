/* ============================================================
   Panel strings shared by every screen. Turkish is the main
   language of the panel; short plain sentences, "sen" form.
   ============================================================ */
import type { ActionErrorCode } from "@/lib/cms/result";
import type { Strings } from "./index";

export interface CommonStrings {
  product: { name: string; sub: string; ownerOnly: string };
  nav: {
    groups: { content: string; resources: string; site: string };
    overview: string;
    projects: string;
    home: string;
    experience: string;
    photos: string;
    media: string;
    translations: string;
    settings: string;
    main: string;
    skipToContent: string;
    openMenu: string;
    closeMenu: string;
  };
  search: {
    placeholder: string;
    title: string;
    empty: string;
    hint: string;
    recent: string;
    pages: string;
    projects: string;
    roles: string;
    homeSections: string;
    results: string;
    keys: { navigate: string; open: string; close: string };
  };
  /** Shown while a page loads, and when a page fails. */
  states: { loading: string; notFoundTitle: string; errorTitle: string; errorText: string; retry: string; backHome: string; errorCode: string };
  shortcuts: { save: string };
  /** The search row and empty line of a dropdown list (e.g. the sector picker). */
  picker: { search: string; clear: string; empty: string };
  chrome: { panelLanguage: string; role: string; userMenu: string; darkTheme: string; lightTheme: string; signOut: string; opensInNewTab: string };
  actions: {
    save: string;
    saving: string;
    cancel: string;
    delete: string;
    edit: string;
    add: string;
    close: string;
    change: string;
    remove: string;
    undo: string;
    viewOnSite: string;
    preview: string;
    seeAll: string;
    moreActions: string;
    dragToReorder: string;
    moveUp: string;
    moveDown: string;
    confirm: string;
  };
  status: { published: string; archived: string; complete: string; missing: string; unsaved: string; saved: string };
  langs: { tr: string; en: string };
  toast: { saved: string; deleted: string; copied: string; dismiss: string };
  errors: Record<ActionErrorCode, string>;
  /** Messages for field-level validation keys (see lib/cms/schema.ts). */
  fields: { required: string; slug: string; date: string; year: string; endBeforeStart: string; statValue: string; url: string; email: string; invalid: string };
  counter: string;
  /** Screen-reader text for reordering a list (drag and drop from the keyboard). */
  sort: { instructions: string; pickedUp: string; moved: string; dropped: string; cancelled: string };
}

export const COMMON: Strings<CommonStrings> = {
  tr: {
    product: { name: "Mert Can Bakır", sub: "İçerik paneli", ownerOnly: "Bu panel yalnızca site sahibi içindir." },
    nav: {
      groups: { content: "İçerik", resources: "Kaynaklar", site: "Site" },
      overview: "Genel bakış",
      projects: "Projeler",
      home: "Anasayfa",
      experience: "Deneyim",
      photos: "Fotoğraflar",
      media: "Medya",
      translations: "Çeviriler",
      settings: "SEO ve ayarlar",
      main: "Panel menüsü",
      skipToContent: "İçeriğe geç",
      openMenu: "Menüyü aç",
      closeMenu: "Menüyü kapat",
    },
    search: {
      placeholder: "İçerikte ara…",
      title: "İçerikte ara",
      empty: "Sonuç bulunamadı.",
      hint: "Sayfa, proje ya da rol adı yaz.",
      pages: "Sayfalar",
      projects: "Projeler",
      roles: "Roller",
      homeSections: "Anasayfa bölümleri",
      recent: "Son açılanlar",
      results: "Sonuçlar",
      keys: { navigate: "gezin", open: "aç", close: "kapat" },
    },
    states: {
      loading: "Sayfa yükleniyor…",
      notFoundTitle: "Sayfa bulunamadı",
      errorTitle: "Bu sayfa açılamadı",
      errorText: "Beklenmedik bir hata oldu. Kaydettiğin içerik güvende; sayfayı yeniden dene.",
      retry: "Yeniden dene",
      backHome: "Genel bakışa dön",
      errorCode: "Hata kodu",
    },
    shortcuts: { save: "Kaydet" },
    picker: { search: "Ara…", clear: "Aramayı temizle", empty: "Sonuç bulunamadı." },
    chrome: {
      panelLanguage: "Panel dili",
      role: "Yönetici",
      userMenu: "Hesap menüsü",
      darkTheme: "Koyu tema",
      lightTheme: "Açık tema",
      signOut: "Çıkış yap",
      opensInNewTab: "(yeni sekmede açılır)",
    },
    actions: {
      save: "Kaydet",
      saving: "Kaydediliyor…",
      cancel: "Vazgeç",
      delete: "Sil",
      edit: "Düzenle",
      add: "Ekle",
      close: "Kapat",
      change: "Değiştir",
      remove: "Kaldır",
      undo: "Geri al",
      viewOnSite: "Sitede gör",
      preview: "Önizle",
      seeAll: "Tümünü gör",
      moreActions: "Diğer işlemler",
      dragToReorder: "Sırayı değiştirmek için sürükle",
      moveUp: "Yukarı taşı",
      moveDown: "Aşağı taşı",
      confirm: "Onayla",
    },
    status: { published: "Yayında", archived: "Arşiv", complete: "Tamam", missing: "Eksik", unsaved: "Kaydedilmemiş değişiklik var", saved: "Kaydedildi" },
    langs: { tr: "Türkçe", en: "English" },
    toast: { saved: "Değişiklikler kaydedildi.", deleted: "Silindi.", copied: "Bağlantı kopyalandı.", dismiss: "Bildirimi kapat" },
    errors: {
      unauthorized: "Oturumun sona erdi. Yeniden giriş yap.",
      validation: "Bazı alanlar eksik ya da hatalı. İşaretli alanları düzelt.",
      notFound: "Aradığın içerik bulunamadı. Silinmiş olabilir.",
      conflict: "İçerik başka bir yerde değişti. Sayfayı yenileyip yeniden dene.",
      rateLimited: "Çok fazla deneme yapıldı. Biraz sonra yeniden dene.",
      tooLarge: "Dosya çok büyük. En fazla 10 MB yükleyebilirsin.",
      unsupported: "Bu dosya türü desteklenmiyor. JPEG, PNG, WebP, SVG ya da video yükle.",
      server: "Bir şeyler ters gitti. Değişiklik kaydedilmedi; yeniden dene.",
    },
    fields: {
      required: "Bu alan zorunlu.",
      slug: "Yalnızca küçük harf, rakam ve tire kullan (ör. yeni-proje).",
      date: "Ay ve yıl seç.",
      year: "Yılı dört haneyle yaz (ör. 2024).",
      endBeforeStart: "Bitiş, başlangıçtan önce olamaz.",
      statValue: "Sayı gir; başına ~, sonuna + ya da % ekleyebilirsin (ör. ~30%).",
      url: "https:// ile başlayan geçerli bir adres gir.",
      email: "ad@alanadi.com biçiminde bir e-posta gir.",
      invalid: "Bu değer geçerli değil.",
    },
    counter: "{count}/{limit}",
    sort: {
      instructions: "Sırayı değiştirmek için boşluk tuşuyla tut, ok tuşlarıyla taşı, boşluk tuşuyla bırak. Vazgeçmek için Escape.",
      pickedUp: "Öğe tutuldu. Konum: {position} / {total}.",
      moved: "Konum: {position} / {total}.",
      dropped: "Öğe bırakıldı. Konum: {position} / {total}.",
      cancelled: "Taşıma iptal edildi. Öğe eski yerinde.",
    },
  },
  en: {
    product: { name: "Mert Can Bakır", sub: "Content panel", ownerOnly: "This panel is for the site owner only." },
    nav: {
      groups: { content: "Content", resources: "Resources", site: "Site" },
      overview: "Overview",
      projects: "Projects",
      home: "Home page",
      experience: "Experience",
      photos: "Photographs",
      media: "Media",
      translations: "Translations",
      settings: "SEO and settings",
      main: "Panel menu",
      skipToContent: "Skip to content",
      openMenu: "Open menu",
      closeMenu: "Close menu",
    },
    search: {
      placeholder: "Search content…",
      title: "Search content",
      empty: "No results.",
      hint: "Type a page, project or role name.",
      pages: "Pages",
      projects: "Projects",
      roles: "Roles",
      homeSections: "Home page sections",
      recent: "Recently opened",
      results: "Results",
      keys: { navigate: "move", open: "open", close: "close" },
    },
    states: {
      loading: "Loading the page…",
      notFoundTitle: "Page not found",
      errorTitle: "This page could not open",
      errorText: "Something unexpected went wrong. Your saved content is safe; try the page again.",
      retry: "Try again",
      backHome: "Back to overview",
      errorCode: "Error code",
    },
    shortcuts: { save: "Save" },
    picker: { search: "Search…", clear: "Clear search", empty: "No results." },
    chrome: {
      panelLanguage: "Panel language",
      role: "Admin",
      userMenu: "Account menu",
      darkTheme: "Dark theme",
      lightTheme: "Light theme",
      signOut: "Sign out",
      opensInNewTab: "(opens in a new tab)",
    },
    actions: {
      save: "Save",
      saving: "Saving…",
      cancel: "Cancel",
      delete: "Delete",
      edit: "Edit",
      add: "Add",
      close: "Close",
      change: "Replace",
      remove: "Remove",
      undo: "Undo",
      viewOnSite: "View on site",
      preview: "Preview",
      seeAll: "See all",
      moreActions: "More actions",
      dragToReorder: "Drag to reorder",
      moveUp: "Move up",
      moveDown: "Move down",
      confirm: "Confirm",
    },
    status: { published: "Published", archived: "Archived", complete: "Complete", missing: "Missing", unsaved: "Unsaved changes", saved: "Saved" },
    langs: { tr: "Türkçe", en: "English" },
    toast: { saved: "Changes saved.", deleted: "Deleted.", copied: "Link copied.", dismiss: "Dismiss notification" },
    errors: {
      unauthorized: "Your session has ended. Sign in again.",
      validation: "Some fields are missing or invalid. Fix the marked fields.",
      notFound: "That content was not found. It may have been deleted.",
      conflict: "The content changed elsewhere. Reload the page and try again.",
      rateLimited: "Too many attempts. Try again in a little while.",
      tooLarge: "The file is too large. The limit is 10 MB.",
      unsupported: "This file type is not supported. Upload a JPEG, PNG, WebP, SVG or a video.",
      server: "Something went wrong. Nothing was saved; try again.",
    },
    fields: {
      required: "This field is required.",
      slug: "Use lowercase letters, digits and dashes only (e.g. new-project).",
      date: "Pick a month and year.",
      year: "Enter the year with four digits (e.g. 2024).",
      endBeforeStart: "The end can't be before the start.",
      statValue: "Enter a number; you can add ~ before and + or % after it (e.g. ~30%).",
      url: "Enter a valid address that starts with https://.",
      email: "Enter an email like name@domain.com.",
      invalid: "This value is not valid.",
    },
    counter: "{count}/{limit}",
    sort: {
      instructions: "To reorder, press Space to pick up, use the arrow keys to move and Space to drop. Press Escape to cancel.",
      pickedUp: "Item picked up. Position {position} of {total}.",
      moved: "Position {position} of {total}.",
      dropped: "Item dropped. Position {position} of {total}.",
      cancelled: "Move cancelled. The item is back in its place.",
    },
  },
};

/** The message for a validation key from the schema; unknown keys fall back to a generic message. */
export function fieldMessage(strings: CommonStrings, key: string | undefined): string | undefined {
  if (!key) return undefined;
  const known = strings.fields as Record<string, string>;
  return known[key] ?? strings.fields.invalid;
}
