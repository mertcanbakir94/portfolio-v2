/* ============================================================
   Strings of "Medya".
   ============================================================ */
import type { Strings } from "./index";

export interface MediaStrings {
  title: string;
  description: string;
  upload: string;
  dropzone: { region: string; title: string; hint: string; browse: string; release: string; targetProject: string; targetSite: string };
  queue: {
    title: string;
    progress: string;
    waiting: string;
    compressing: string;
    uploading: string;
    done: string;
    failed: string;
    clear: string;
    allDone: string;
    someFailed: string;
    network: string;
  };
  /** Making a video ready for the site, and why it failed. */
  clip: Record<"preparing" | "notVideo" | "unreadable" | "tooLong" | "sourceTooLarge" | "cancelled" | "otherKind", string>;
  filters: {
    search: string;
    searchLabel: string;
    project: string;
    projectAll: string;
    projectValue: string;
    projectSite: string;
    type: string;
    typeAll: string;
    typeValue: string;
    view: string;
    grid: string;
    list: string;
    clear: string;
    count: string;
  };
  card: { select: string; siteFile: string; cover: string; siteWide: string; noPreview: string };
  table: { caption: string; name: string; type: string; size: string; dimensions: string; project: string; date: string; selectAll: string; unknown: string };
  selection: {
    region: string;
    single: string;
    many: string;
    clear: string;
    copy: string;
    copyFailed: string;
    replace: string;
    replaced: string;
    delete: string;
    siteFileNote: string;
  };
  remove: {
    titleOne: string;
    titleMany: string;
    textOne: string;
    textMany: string;
    skipped: string;
    blockedTitle: string;
    inUse: string;
    inUseMore: string;
    siteFiles: string;
    confirm: string;
    deleted: string;
  };
  empty: { title: string; text: string; noneTitle: string; noneText: string };
}

export const MEDIA: Strings<MediaStrings> = {
  tr: {
    title: "Medya",
    description: "Kapaklar, ekran görüntüleri, mockup dosyaları ve kısa videolar.",
    upload: "Dosya yükle",
    dropzone: {
      region: "Dosya yükleme alanı",
      title: "Dosya seç veya buraya sürükle",
      hint: "JPEG, PNG, WebP veya SVG, en fazla 10 MB · MP4, MOV veya WebM video, yüklenirken sıkıştırılır",
      browse: "Dosyalara göz at",
      release: "Yüklemek için bırak",
      targetProject: "Dosyalar {project} projesine eklenir.",
      targetSite: "Dosyalar site geneline eklenir. Bir projeye eklemek için önce proje filtresinden projeyi seç.",
    },
    queue: {
      title: "Yüklemeler",
      progress: "{done} / {total} dosya tamamlandı",
      waiting: "Sırada",
      compressing: "Video sıkıştırılıyor… %{percent}",
      uploading: "Yükleniyor…",
      done: "Yüklendi",
      failed: "Yüklenemedi",
      clear: "Listeyi temizle",
      allDone: "{count} dosya yüklendi.",
      someFailed: "{done} dosya yüklendi, {failed} dosya yüklenemedi.",
      network: "Dosya gönderilemedi. Bağlantını kontrol edip yeniden dene.",
    },
    clip: {
      preparing: "Video sıkıştırılıyor. Bitene kadar bu sayfada kal.",
      notVideo: "Bu dosya video değil. MP4, MOV ya da WebM seç.",
      unreadable: "Video açılamadı. MP4, MOV ya da WebM olarak yeniden dışa aktarıp dene.",
      tooLong: "Video sıkıştırıldıktan sonra da 4 MB’tan büyük. Daha kısa bir video yükle.",
      sourceTooLarge: "Video çok büyük. En fazla 150 MB olabilir.",
      cancelled: "Yükleme iptal edildi.",
      otherKind: "Görselin yerine görsel, videonun yerine video seç.",
    },
    filters: {
      search: "Dosya adı ara…",
      searchLabel: "Dosya adında ara",
      project: "Proje",
      projectAll: "Proje: tümü",
      projectValue: "Proje: {name}",
      projectSite: "Proje: site geneli",
      type: "Tür",
      typeAll: "Tür: tümü",
      typeValue: "Tür: {name}",
      view: "Görünüm",
      grid: "Izgara",
      list: "Liste",
      clear: "Filtreleri temizle",
      count: "{count} dosya",
    },
    card: { select: "{name} dosyasını seç", siteFile: "Site dosyası", cover: "kapak", siteWide: "Site geneli", noPreview: "Önizleme yok" },
    table: {
      caption: "Medya dosyaları",
      name: "Ad",
      type: "Tür",
      size: "Boyut",
      dimensions: "Ölçü",
      project: "Proje",
      date: "Tarih",
      selectAll: "Listedeki tüm dosyaları seç",
      unknown: "Bilinmiyor",
    },
    selection: {
      region: "Seçili dosyalar",
      single: "1 dosya seçildi · {name}",
      many: "{count} dosya seçildi",
      clear: "Seçimi kaldır",
      copy: "Bağlantıyı kopyala",
      copyFailed: "Bağlantı kopyalanamadı. Adresi elle kopyala: {url}",
      replace: "Dosyayı değiştir",
      replaced: "Dosya değiştirildi.",
      delete: "Sil",
      siteFileNote: "Site dosyaları siteyle birlikte gelir; panelden değiştirilemez ve silinemez.",
    },
    remove: {
      titleOne: "{name} silinsin mi?",
      titleMany: "{count} dosya silinsin mi?",
      textOne: "Dosya kalıcı olarak silinir. Bu işlem geri alınamaz.",
      textMany: "{count} dosya kalıcı olarak silinir. Bu işlem geri alınamaz.",
      skipped: "Şu dosyalar silinmeyecek:",
      blockedTitle: "Seçtiğin dosyalar silinemez",
      inUse: "{name}, {projects} içinde kullanılıyor; önce projeden kaldır.",
      inUseMore: "{count} dosya daha projelerde kullanılıyor.",
      siteFiles: "{count} dosya siteyle birlikte geliyor; panelden silinemez.",
      confirm: "Sil",
      deleted: "{count} dosya silindi.",
    },
    empty: {
      title: "Eşleşen dosya yok",
      text: "Aramayı ya da filtreleri değiştir.",
      noneTitle: "Henüz dosya yok",
      noneText: "İlk dosyayı yukarıdaki alana sürükle ya da dosyalara göz at.",
    },
  },
  en: {
    title: "Media",
    description: "Covers, screenshots, mockup files and short clips.",
    upload: "Upload file",
    dropzone: {
      region: "File upload area",
      title: "Choose a file or drag it here",
      hint: "JPEG, PNG, WebP or SVG, up to 10 MB · MP4, MOV or WebM video, compressed while uploading",
      browse: "Browse files",
      release: "Drop to upload",
      targetProject: "Files are added to the {project} project.",
      targetSite: "Files are added site-wide. To add them to a project, pick the project in the project filter first.",
    },
    queue: {
      title: "Uploads",
      progress: "{done} / {total} files finished",
      waiting: "Waiting",
      compressing: "Compressing the video… {percent}%",
      uploading: "Uploading…",
      done: "Uploaded",
      failed: "Not uploaded",
      clear: "Clear list",
      allDone: "{count} files uploaded.",
      someFailed: "{done} files uploaded, {failed} files failed.",
      network: "The file could not be sent. Check your connection and try again.",
    },
    clip: {
      preparing: "Compressing the video. Stay on this page until it is done.",
      notVideo: "This file is not a video. Choose an MP4, MOV or WebM.",
      unreadable: "The video could not be opened. Export it again as MP4, MOV or WebM and retry.",
      tooLong: "The video is still over 4 MB after compression. Upload a shorter one.",
      sourceTooLarge: "The video is too large. The limit is 150 MB.",
      cancelled: "The upload was cancelled.",
      otherKind: "Replace an image with an image, and a video with a video.",
    },
    filters: {
      search: "Search file names…",
      searchLabel: "Search by file name",
      project: "Project",
      projectAll: "Project: all",
      projectValue: "Project: {name}",
      projectSite: "Project: site-wide",
      type: "Type",
      typeAll: "Type: all",
      typeValue: "Type: {name}",
      view: "View",
      grid: "Grid",
      list: "List",
      clear: "Clear filters",
      count: "{count} files",
    },
    card: { select: "Select {name}", siteFile: "Site file", cover: "cover", siteWide: "Site-wide", noPreview: "No preview" },
    table: {
      caption: "Media files",
      name: "Name",
      type: "Type",
      size: "Size",
      dimensions: "Dimensions",
      project: "Project",
      date: "Date",
      selectAll: "Select every file in the list",
      unknown: "Unknown",
    },
    selection: {
      region: "Selected files",
      single: "1 file selected · {name}",
      many: "{count} files selected",
      clear: "Clear selection",
      copy: "Copy link",
      copyFailed: "The link could not be copied. Copy the address by hand: {url}",
      replace: "Replace file",
      replaced: "File replaced.",
      delete: "Delete",
      siteFileNote: "Site files ship with the site; they can't be replaced or deleted from the panel.",
    },
    remove: {
      titleOne: "Delete {name}?",
      titleMany: "Delete {count} files?",
      textOne: "The file is deleted for good. This can't be undone.",
      textMany: "{count} files are deleted for good. This can't be undone.",
      skipped: "These files will not be deleted:",
      blockedTitle: "The files you selected can't be deleted",
      inUse: "{name} is used in {projects}; remove it from the project first.",
      inUseMore: "{count} more files are used in projects.",
      siteFiles: "{count} files ship with the site; they can't be deleted from the panel.",
      confirm: "Delete",
      deleted: "{count} files deleted.",
    },
    empty: {
      title: "No matching files",
      text: "Change the search or the filters.",
      noneTitle: "No files yet",
      noneText: "Drag the first file onto the area above, or browse your files.",
    },
  },
};
