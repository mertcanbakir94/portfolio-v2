/* Words of the publish card in the sidebar and the "what will go live" dialog. */
import type { CmsLocale } from "@/lib/cms/schema";

export interface PublishWords {
  pendingTitle: string;
  pendingText: string;
  upToDate: string;
  upToDateText: string;
  neverPublished: string;
  publish: string;
  publishCount: string;
  seeChanges: string;
  dialogTitle: string;
  dialogText: string;
  more: string;
  published: string;
  cancel: string;
}

export const PUBLISH: Readonly<Record<CmsLocale, PublishWords>> = {
  tr: {
    pendingTitle: "{count} değişiklik yayında değil",
    pendingText: "Kaydettiklerin, yayınlayınca sitede görünür.",
    upToDate: "Site güncel",
    upToDateText: "Son yayın: {date}",
    neverPublished: "Henüz yayın yapılmadı.",
    publish: "Yayınla",
    publishCount: "{count} değişikliği yayınla",
    seeChanges: "Neler değişti?",
    dialogTitle: "Yayınlanacak değişiklikler",
    dialogText: "Yayınlayınca bunların hepsi sitede görünür.",
    more: "ve {count} değişiklik daha",
    published: "{count} değişiklik yayınlandı. Site güncel.",
    cancel: "Vazgeç",
  },
  en: {
    pendingTitle: "{count} changes not live yet",
    pendingText: "What you saved shows on the site once you publish.",
    upToDate: "The site is up to date",
    upToDateText: "Last published: {date}",
    neverPublished: "Nothing published yet.",
    publish: "Publish",
    publishCount: "Publish {count} changes",
    seeChanges: "What changed?",
    dialogTitle: "Changes to publish",
    dialogText: "Publishing puts all of these on the site.",
    more: "and {count} more",
    published: "{count} changes published. The site is up to date.",
    cancel: "Cancel",
  },
};
