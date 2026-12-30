/* ============================================================
   Strings of "SEO ve ayarlar".
   ============================================================ */
import type { Strings } from "./index";

interface Row {
  title: string;
  help: string;
}

export interface SettingsStrings {
  title: string;
  description: string;
  tabsLabel: string;
  tabs: { general: string; seo: string; social: string; languages: string };
  saved: string;
  general: {
    name: Row & { label: string };
    email: Row & { label: string };
    role: Row;
    location: Row;
    currentTitle: Row;
  };
  seo: {
    title: Row;
    description: Row;
    /** "{count} / {limit} karakter" */
    counter: string;
    /** Added to the counter when the text is past the limit. */
    over: string;
    preview: Row & { label: string; empty: string };
    address: Row & { label: string; indexable: string; notIndexable: string };
    topics: Row & { add: string; remove: string; placeholder: string };
  };
  social: {
    linkedin: Row & { label: string };
    dribbble: Row & { label: string };
    email: Row & { label: string; change: string };
  };
  languages: {
    default: Row & { label: string };
    note: Row & { text: string };
  };
}

export const SETTINGS: Strings<SettingsStrings> = {
  tr: {
    title: "SEO ve ayarlar",
    description: "Site kimliği, arama sonuçlarındaki görünüm ve sosyal bağlantılar.",
    tabsLabel: "Ayar bölümleri",
    tabs: { general: "Genel", seo: "SEO", social: "Sosyal", languages: "Diller" },
    saved: "Ayarlar kaydedildi.",
    general: {
      name: { title: "Ad", help: "Menüde, hero'da ve footer'da görünür.", label: "Ad soyad" },
      email: { title: "E-posta", help: "İletişim bölümündeki bağlantılar bu adresi kullanır.", label: "E-posta adresi" },
      role: { title: "Rol", help: "Hero'da ve paylaşım görsellerinde görünen kısa meslek tanımı." },
      location: { title: "Konum", help: "Şehir, ülke (ör. İstanbul, Türkiye). Arama motorlarına verilen kişi bilgisinde kullanılır." },
      currentTitle: { title: "Durum satırı", help: "Hero'da adının üstünde, yeşil noktanın yanındaki kısa satır (ör. iş tekliflerine açık olduğun). Unvanı burada tekrarlama: unvan Rol alanında ve sitenin her yerinde o kullanılıyor." },
    },
    seo: {
      title: { title: "Sayfa başlığı", help: "Tarayıcı sekmesinde ve arama sonucunda görünür. En fazla 60 karakter." },
      description: { title: "Açıklama", help: "Arama sonucunda başlığın altında çıkan metin. En fazla 160 karakter." },
      counter: "{count} / {limit} karakter",
      over: "{count} karakter fazla; arama sonucunda kesilir",
      preview: {
        title: "Arama sonucu önizlemesi",
        help: "Google'da yaklaşık böyle görünür. Uzun başlık ve açıklamalar kesilir.",
        label: "Arama sonucu önizlemesi",
        empty: "Başlık ya da açıklama boş.",
      },
      address: {
        title: "Site adresi",
        help: "Kanonik adres ve site haritası bu adresi kullanır.",
        label: "Adres",
        indexable: "Arama motorları siteyi dizine eklesin",
        notIndexable: "Kapalıyken site arama sonuçlarında çıkmaz.",
      },
      topics: {
        title: "Uzmanlık konuları",
        help: "Yapılandırılmış veride kullanılır (Person.knowsAbout). Hepsi CV'de geçen konular.",
        add: "Konu ekle",
        remove: "{name} konusunu kaldır",
        placeholder: "Yeni konu",
      },
    },
    social: {
      linkedin: { title: "LinkedIn", help: "Deneyim bölümündeki bağlantı bu adresi kullanır. Boş bırakabilirsin.", label: "LinkedIn adresi" },
      dribbble: { title: "Dribbble", help: "Arama motorlarına verilen profil bağlantısı (sameAs). Boş bırakabilirsin.", label: "Dribbble adresi" },
      email: { title: "İletişim e-postası", help: "İletişim bölümünde gösterilen adres.", label: "E-posta", change: "Genel sekmesinde değiştir" },
    },
    languages: {
      default: { title: "Varsayılan dil", help: "Ziyaretçinin dili belirlenemediğinde site bu dilde açılır.", label: "Varsayılan site dili" },
      note: { title: "Yayın dilleri", help: "Site iki dilde yayınlanır.", text: "Site Türkçe ve İngilizce yayınlanır. Bir dilde boş kalan alanları Çeviriler sayfasında görebilirsin." },
    },
  },
  en: {
    title: "SEO and settings",
    description: "Site identity, how it looks in search results, and social links.",
    tabsLabel: "Settings sections",
    tabs: { general: "General", seo: "SEO", social: "Social", languages: "Languages" },
    saved: "Settings saved.",
    general: {
      name: { title: "Name", help: "Shown in the menu, the hero and the footer.", label: "Full name" },
      email: { title: "Email", help: "The links in the contact section use this address.", label: "Email address" },
      role: { title: "Role", help: "The short job description shown in the hero and on share images." },
      location: { title: "Location", help: "City, country (e.g. Istanbul, Turkey). Used in the person details given to search engines." },
      currentTitle: { title: "Status line", help: "The short line above your name in the hero, beside the green dot (for example that you are open to offers). Don't repeat your title here: the Role field holds it and the whole site uses that one." },
    },
    seo: {
      title: { title: "Page title", help: "Shown in the browser tab and in search results. Up to 60 characters." },
      description: { title: "Description", help: "The text under the title in search results. Up to 160 characters." },
      counter: "{count} / {limit} characters",
      over: "{count} characters over; it is cut in search results",
      preview: {
        title: "Search result preview",
        help: "Roughly how it looks on Google. Long titles and descriptions are cut.",
        label: "Search result preview",
        empty: "The title or the description is empty.",
      },
      address: {
        title: "Site address",
        help: "The canonical address and the sitemap use this address.",
        label: "Address",
        indexable: "Let search engines index the site",
        notIndexable: "While this is off, the site doesn't appear in search results.",
      },
      topics: {
        title: "Areas of expertise",
        help: "Used in structured data (Person.knowsAbout). All of them are topics from the CV.",
        add: "Add topic",
        remove: "Remove the topic {name}",
        placeholder: "New topic",
      },
    },
    social: {
      linkedin: { title: "LinkedIn", help: "The link in the experience section uses this address. You can leave it empty.", label: "LinkedIn address" },
      dribbble: { title: "Dribbble", help: "The profile link given to search engines (sameAs). You can leave it empty.", label: "Dribbble address" },
      email: { title: "Contact email", help: "The address shown in the contact section.", label: "Email", change: "Change it on the General tab" },
    },
    languages: {
      default: { title: "Default language", help: "The site opens in this language when the visitor's language can't be detected.", label: "Default site language" },
      note: { title: "Published languages", help: "The site is published in two languages.", text: "The site is published in Turkish and English. Fields that are empty in one language are listed on the Translations page." },
    },
  },
};
