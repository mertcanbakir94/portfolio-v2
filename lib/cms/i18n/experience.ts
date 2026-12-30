/* ============================================================
   Strings of "Deneyim".
   ============================================================ */
import type { CmsLocale } from "@/lib/cms/schema";
import type { Strings } from "./index";

export interface ExperienceStrings {
  title: string;
  description: string;
  addRole: string;
  /** Names the list of role cards for screen readers. */
  listLabel: string;
  newRole: string;
  newRoleNote: string;
  untitled: string;
  /** Short mark on a card with edits that are not saved yet. */
  unsaved: string;
  /** Shown instead of an end date while the role is current. */
  present: string;
  period: string;
  fields: {
    company: string;
    start: string;
    end: string;
    monthPlaceholder: string;
    current: string;
    selected: string;
    selectedHint: string;
    /** Opens the list of published projects; a project picked there links to its case study. */
    pickProject: string;
    addProject: string;
    removeProject: string;
    /** Public pages of the chips without a case study. */
    links: string;
    linksHint: string;
  };
  save: string;
  delete: string;
  saved: string;
  created: string;
  deleted: string;
  reordered: string;
  confirmDelete: { title: string; text: string };
  drag: string;
  actionsFor: string;
  empty: { title: string; text: string };
}

export const EXPERIENCE: Strings<ExperienceStrings> = {
  tr: {
    title: "Deneyim",
    description: "Roller, şirketler ve tarih aralıkları. Sıra, sitedeki sırayı belirler.",
    addRole: "Rol ekle",
    listLabel: "Roller",
    newRole: "Yeni rol",
    newRoleNote: "Henüz kaydedilmedi",
    untitled: "Adsız rol",
    unsaved: "Kaydedilmedi",
    present: "Günümüz",
    period: "{start} – {end}",
    fields: {
      company: "Şirket",
      start: "Başlangıç",
      end: "Bitiş",
      monthPlaceholder: "YYYY-AA",
      current: "Hâlâ burada çalışıyorum",
      selected: "Seçili projeler",
      selectedHint: "“Projelerinden seç” ile eklenenler sitede vaka çalışmasına bağlanır. + ile kendin yazdıklarına aşağıdaki “Proje linkleri”nden adres verebilirsin.",
      pickProject: "Projelerinden seç",
      addProject: "Proje ekle",
      removeProject: "{name} projesini kaldır",
      links: "Proje linkleri",
      linksHint: "Vaka çalışması olmayan projeler sitede bu adrese bağlanır. Boş bırakırsan proje adı link olmadan görünür.",
    },
    save: "Rolü kaydet",
    delete: "Rolü sil",
    saved: "Rol kaydedildi.",
    created: "Rol eklendi.",
    deleted: "Rol silindi.",
    reordered: "Sıra güncellendi.",
    confirmDelete: { title: "Bu rol silinsin mi?", text: "“{role}” silinecek. Bu işlem geri alınamaz." },
    drag: "{role}: sırayı değiştirmek için sürükle",
    actionsFor: "{role}: diğer işlemler",
    empty: { title: "Henüz rol yok", text: "İlk rolü eklemek için “Rol ekle” düğmesine bas." },
  },
  en: {
    title: "Experience",
    description: "Roles, companies and date ranges. The order here is the order on the site.",
    addRole: "Add role",
    listLabel: "Roles",
    newRole: "New role",
    newRoleNote: "Not saved yet",
    untitled: "Untitled role",
    unsaved: "Unsaved",
    present: "Present",
    period: "{start} – {end}",
    fields: {
      company: "Company",
      start: "Start",
      end: "End",
      monthPlaceholder: "YYYY-MM",
      current: "I still work here",
      selected: "Selected projects",
      selectedHint: "Projects added with “Choose from your projects” link to their case study on the site. Names you type with + get their address under “Project links” below.",
      pickProject: "Choose from your projects",
      addProject: "Add project",
      removeProject: "Remove {name}",
      links: "Project links",
      linksHint: "Projects without a case study link to this address on the site. Leave it empty to show the name without a link.",
    },
    save: "Save role",
    delete: "Delete role",
    saved: "Role saved.",
    created: "Role added.",
    deleted: "Role deleted.",
    reordered: "Order updated.",
    confirmDelete: { title: "Delete this role?", text: "“{role}” will be deleted. This can't be undone." },
    drag: "{role}: drag to reorder",
    actionsFor: "{role}: more actions",
    empty: { title: "No roles yet", text: "Press “Add role” to add the first one." },
  },
};

/** Labels of content fields: the Turkish column is labelled in Turkish, the English one in English. */
export const ROLE_FIELD_LABELS: Record<"title" | "summary", Record<CmsLocale, string>> = {
  title: { tr: "Unvan", en: "Title" },
  summary: { tr: "Özet", en: "Summary" },
};
