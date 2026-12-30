/* ============================================================
   Strings of "Fotoğraflar".
   ============================================================ */
import type { CmsLocale } from "@/lib/cms/schema";
import type { Strings } from "./index";

export interface PhotosStrings {
  title: string;
  description: string;
  upload: string;
  dropzone: { title: string; hint: string; note: string };
  /** Upload failures the panel's common messages do not fit. */
  failures: { tooLarge: string; unsupported: string; full: string };
  /** "{link}" is the link to the home page editor. */
  copyNote: string;
  copyLink: string;
  list: string;
  count: string;
  /** Shown below that number: with fewer, a wide screen shows a photo twice in one row. */
  fewHint: string;
  card: { edit: string; untitled: string; landscape: string; portrait: string; square: string; live: string; waiting: string; hidden: string; details: string; unsaved: string; noPreview: string };
  editor: { title: string; position: string; year: string; yearHint: string; show: string; showHint: string; saveNext: string; saved: string };
  gear: { title: string; hint: string; camera: string; lens: string; focalLength: string };
  remove: { button: string; title: string; text: string; deleted: string };
  empty: { title: string; text: string };
}

export const PHOTOS_PAGE: Strings<PhotosStrings> = {
  tr: {
    title: "Fotoğraflar",
    description: "Kendi çektiğin fotoğraflar. Anasayfada iki satır hâlinde, her ziyarette farklı bir sırayla görünür.",
    upload: "Fotoğraf yükle",
    dropzone: {
      title: "Fotoğraf seç veya buraya sürükle",
      hint: "JPEG, PNG veya WebP",
      note: "Büyük dosyaları küçültmene gerek yok: yüklenirken uzun kenarı 2560 piksele iner, çekim yılı ve kamera bilgileri dosyadan okunur, konum bilgisi silinir.",
    },
    failures: {
      tooLarge: "Dosya çok büyük. En fazla 80 MB olabilir.",
      unsupported: "Bu dosya açılamadı. JPEG, PNG ya da WebP yükle; RAW dosyasını önce JPEG olarak dışa aktar.",
      full: "En fazla {limit} fotoğraf eklenebilir. Yer açmak için birini sil.",
    },
    copyNote: "Bölümün başlığı ve açıklaması Anasayfa ekranında.",
    copyLink: "Başlığı düzenle",
    list: "Fotoğraflar",
    count: "{count} fotoğraf",
    fewHint: "Geniş ekranlarda aynı fotoğrafın iki kez görünmemesi için yaklaşık {enough} fotoğraf gerekir.",
    card: {
      edit: "{name}: bilgileri düzenle",
      untitled: "Yer ve yıl yazılmadı",
      landscape: "Yatay",
      portrait: "Dikey",
      square: "Kare",
      live: "yayında",
      waiting: "yayın bekliyor",
      hidden: "gizli",
      details: "Bilgi eksik",
      unsaved: "Kaydedilmedi",
      noPreview: "Önizleme yok",
    },
    editor: {
      title: "Fotoğraf bilgileri",
      position: "{n} / {total}",
      year: "Yıl",
      yearHint: "Yüklerken çekim tarihinden okunur. Yer adıyla birlikte, fotoğraf büyütülünce görünür.",
      show: "Sitede göster",
      showHint: "Kapalıyken fotoğraf panelde kalır, sitede görünmez.",
      saveNext: "Kaydet ve sonraki",
      saved: "Fotoğraf bilgileri kaydedildi.",
    },
    gear: {
      title: "Çekim bilgileri",
      hint: "Yüklerken fotoğraf dosyasından okunur ve fotoğraf büyütülünce görünür. Boş bıraktığın yazılmaz.",
      camera: "Kamera",
      lens: "Lens",
      focalLength: "Odak uzaklığı (mm)",
    },
    remove: {
      button: "Fotoğrafı sil",
      title: "Fotoğraf silinsin mi?",
      text: "“{name}” panelden hemen, siteden sonraki yayında kalkar. Geri alınamaz.",
      deleted: "Fotoğraf silindi.",
    },
    empty: { title: "Henüz fotoğraf yok", text: "Fotoğraf yükleyip yayınlayana kadar bu bölüm sitede görünmez." },
  },
  en: {
    title: "Photographs",
    description: "Photos you took yourself. The home page shows them in two rows, in a different order on every visit.",
    upload: "Upload photos",
    dropzone: {
      title: "Choose photos or drop them here",
      hint: "JPEG, PNG or WebP",
      note: "No need to shrink large files: the longest side becomes 2560 pixels on upload, the year and the camera details are read from the file, and the location inside is removed.",
    },
    failures: {
      tooLarge: "The file is too large. The limit is 80 MB.",
      unsupported: "This file could not be opened. Upload a JPEG, PNG or WebP; export a RAW file as JPEG first.",
      full: "You can add {limit} photos at most. Delete one to make room.",
    },
    copyNote: "The heading and lead of the section are on the Home page screen.",
    copyLink: "Edit the heading",
    list: "Photographs",
    count: "{count} photos",
    fewHint: "It takes about {enough} photos to keep a wide screen from showing the same one twice.",
    card: {
      edit: "{name}: edit details",
      untitled: "No place or year yet",
      landscape: "Landscape",
      portrait: "Portrait",
      square: "Square",
      live: "live",
      waiting: "waiting to be published",
      hidden: "hidden",
      details: "Details missing",
      unsaved: "Not saved",
      noPreview: "No preview",
    },
    editor: {
      title: "Photo details",
      position: "{n} / {total}",
      year: "Year",
      yearHint: "Read from the date the photo was taken on upload. Shown with the place name when the photo is enlarged.",
      show: "Show on the site",
      showHint: "When off, the photo stays in the panel and is left out of the site.",
      saveNext: "Save and next",
      saved: "Photo details saved.",
    },
    gear: {
      title: "Camera details",
      hint: "Read from the photo file on upload and shown when the photo is enlarged. What you leave empty is left out.",
      camera: "Camera",
      lens: "Lens",
      focalLength: "Focal length (mm)",
    },
    remove: {
      button: "Delete photo",
      title: "Delete this photo?",
      text: "“{name}” leaves the panel now and the site with the next publish. This can't be undone.",
      deleted: "Photo deleted.",
    },
    empty: { title: "No photos yet", text: "The section stays off the site until you upload photos and publish them." },
  },
};

/** Labels of content fields: the Turkish column is labelled in Turkish, the English one in English. */
export const PHOTO_FIELD_LABELS: Record<"place", Record<CmsLocale, string>> = {
  place: { tr: "Yer", en: "Place" },
};
