/* Words of the clip editor (components/panel/projects/clip-editor.tsx): the videos of a section and its timed steps. */
import type { CmsLocale } from "@/lib/cms/schema";

type Words = Record<CmsLocale, string>;

/** Labels over the site's own copy, each in the language of its column. */
export const STEP_LABELS: Record<"title" | "caption", Words> = {
  title: { tr: "Adım başlığı", en: "Step title" },
  caption: { tr: "Kısa açıklama", en: "Short note" },
};

export interface ClipEditorWords {
  layout: string;
  layouts: { beside: string; above: string };
  desktop: string;
  desktopHint: string;
  desktopMissing: string;
  phone: string;
  phoneShort: string;
  phoneHint: string;
  upload: string;
  replace: string;
  library: string;
  compressing: string;
  keepOpen: string;
  sending: string;
  cancel: string;
  /** An upload that ended because its form was closed. */
  stopped: string;
  leave: { title: string; text: string; confirm: string; stay: string };
  added: string;
  addedSmaller: string;
  steps: string;
  stepsHint: string;
  preview: string;
  previewOf: string;
  timeline: string;
  step: string;
  seconds: string;
  secondsError: string;
  untilEnd: string;
  untilEndOpen: string;
  startsAt: string;
  startHere: string;
  removeStep: string;
  stepRemoved: string;
  addStep: string;
  spread: string;
  tooShort: string;
  overrun: string;
  lengthsDiffer: string;
}

export const CLIP_EDITOR: Readonly<Record<CmsLocale, ClipEditorWords>> = {
  tr: {
    layout: "Yerleşim",
    layouts: { beside: "Adımlar videonun yanında (telefon)", above: "Adımlar videonun üstünde (geniş)" },
    desktop: "Ana video",
    desktopHint: "Bilgisayarda ve telefonda oynar. MP4, MOV veya WebM; yüklerken sıkıştırılır.",
    desktopMissing: "Ana video eklenene kadar bu bölümün videosu ve adımları sitede görünmez.",
    phone: "Mobil için ayrı video (isteğe bağlı)",
    phoneShort: "Mobil video",
    phoneHint: "Telefonda ana videonun yerine oynar. Boş bırakırsan orada da ana video oynar.",
    upload: "Video yükle",
    replace: "Değiştir",
    library: "Kütüphaneden seç",
    compressing: "Sıkıştırılıyor… %{percent}",
    keepOpen: "Yaklaşık bir dakika sürer; bu sırada adımları yazabilirsin.",
    sending: "Gönderiliyor…",
    cancel: "Vazgeç",
    stopped: "Bölüm kapandığı için video yüklenmedi. Yeniden yükle.",
    leave: { title: "Video hâlâ yükleniyor", text: "Buradan çıkarsan yükleme durur ve videoyu yeniden seçmen gerekir.", confirm: "Yüklemeyi durdur", stay: "Bekle" },
    added: "Video eklendi ({after}). Sitede görünmesi için kaydedip yayınla.",
    addedSmaller: "Video eklendi, {before} yerine {after}. Sitede görünmesi için kaydedip yayınla.",
    steps: "Adımlar ve süreleri",
    stepsHint: "Adımlar videoyla birlikte ilerler. Bir adımın süresini değiştirince sonrakiler kayar, son adım videonun sonuna kadar kalır. Önizlemeyi bir ana getirip adımı oraya da alabilirsin.",
    preview: "Önizleme",
    previewOf: "Önizlenen video",
    timeline: "Adımların video içindeki yeri",
    step: "Adım {n}",
    seconds: "Süre (saniye)",
    secondsError: "0’dan büyük bir sayı yaz, örnek: 2,5.",
    untilEnd: "Videonun sonuna kadar: {seconds} sn",
    untilEndOpen: "Videonun sonuna kadar",
    startsAt: "Başlangıç: {at} sn",
    startHere: "Önizlemedeki ana al ({at} sn)",
    removeStep: "{n}. adımı sil",
    stepRemoved: "{n}. adım silindi.",
    addStep: "Adım ekle",
    spread: "Süreleri eşitle",
    tooShort: "Kısa: açıklamayı okumaya yetmeyebilir.",
    overrun: "Adımların toplamı videodan uzun ({length} sn), son adımlar gösterilmez. Süreleri kısalt ya da eşitle.",
    lengthsDiffer: "Ana ({desktop} sn) ve mobil ({phone} sn) videoların uzunlukları farklı. Adımlar mobilde görüntüyle tam eşleşmeyebilir.",
  },
  en: {
    layout: "Layout",
    layouts: { beside: "Steps beside the video (phone)", above: "Steps above the video (wide)" },
    desktop: "Main video",
    desktopHint: "Plays on computers and phones. MP4, MOV or WebM; compressed while uploading.",
    desktopMissing: "Until a main video is added, this section's video and steps stay off the site.",
    phone: "Separate video for mobile (optional)",
    phoneShort: "Mobile video",
    phoneHint: "Plays on phones in place of the main video. Left empty, they play the main one too.",
    upload: "Upload video",
    replace: "Replace",
    library: "Choose from library",
    compressing: "Compressing… {percent}%",
    keepOpen: "Takes about a minute; you can write the steps meanwhile.",
    sending: "Sending…",
    cancel: "Cancel",
    stopped: "The section was closed, so the video was not uploaded. Upload it again.",
    leave: { title: "The video is still uploading", text: "If you leave, the upload stops and you will have to choose the video again.", confirm: "Stop the upload", stay: "Wait" },
    added: "Video added ({after}). Save and publish to show it on the site.",
    addedSmaller: "Video added, {after} instead of {before}. Save and publish to show it on the site.",
    steps: "Steps and their timing",
    stepsHint: "The steps move with the video. Changing one step's time shifts the ones after it, and the last step stays until the video ends. You can also bring the preview to a moment and move a step there.",
    preview: "Preview",
    previewOf: "Previewed video",
    timeline: "Where the steps sit in the video",
    step: "Step {n}",
    seconds: "Time (seconds)",
    secondsError: "Enter a number above 0, e.g. 2.5.",
    untilEnd: "Until the video ends: {seconds} s",
    untilEndOpen: "Until the video ends",
    startsAt: "Start: {at} s",
    startHere: "Move to previewed moment ({at} s)",
    removeStep: "Delete step {n}",
    stepRemoved: "Step {n} deleted.",
    addStep: "Add step",
    spread: "Even out the times",
    tooShort: "Short: may not be enough to read the note.",
    overrun: "The steps add up to more than the video ({length} s), so the last ones never show. Shorten or even out the times.",
    lengthsDiffer: "The main ({desktop} s) and mobile ({phone} s) videos differ in length. On phones the steps may not match the picture exactly.",
  },
};
