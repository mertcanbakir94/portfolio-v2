/* Words of the block editor (components/panel/projects/block-editor.tsx): block names, field names, actions. */
import type { CmsLocale, Localized } from "@/lib/cms/schema";

type Words = Record<CmsLocale, string>;

export const BLOCK_KINDS: Readonly<Record<string, Words>> = {
  text: { tr: "Metin", en: "Text" },
  list: { tr: "Liste", en: "List" },
  steps: { tr: "Adımlar", en: "Steps" },
  cards: { tr: "Kartlar", en: "Cards" },
  columns: { tr: "Sütunlar", en: "Columns" },
  timeline: { tr: "Zaman çizelgesi", en: "Timeline" },
  bento: { tr: "Bento", en: "Bento" },
  swatches: { tr: "Renkler", en: "Colours" },
  metrics: { tr: "Rakamlar", en: "Figures" },
  decisions: { tr: "Kararlar", en: "Decisions" },
  quote: { tr: "Alıntı", en: "Quote" },
  callout: { tr: "Not kutusu", en: "Callout" },
  personas: { tr: "Personalar", en: "Personas" },
  journey: { tr: "Kullanıcı yolculuğu", en: "User journey" },
  flow: { tr: "Akış", en: "Flow" },
  table: { tr: "Tablo", en: "Table" },
  media: { tr: "Görseller", en: "Images" },
  image: { tr: "Tek görsel", en: "Single image" },
  versions: { tr: "Sürümler", en: "Versions" },
  legend: { tr: "Numaralı notlar", en: "Numbered notes" },
};

/** Name of one field. */
export const FIELD_NAMES: Readonly<Record<string, Words>> = {
  title: { tr: "Başlık", en: "Title" },
  body: { tr: "Metin", en: "Text" },
  text: { tr: "Metin", en: "Text" },
  kicker: { tr: "Üst başlık", en: "Kicker" },
  label: { tr: "Etiket", en: "Label" },
  decision: { tr: "Karar", en: "Decision" },
  instead: { tr: "Bunun yerine", en: "Instead of" },
  why: { tr: "Neden", en: "Why" },
  name: { tr: "Ad", en: "Name" },
  role: { tr: "Rol", en: "Role" },
  quote: { tr: "Alıntı", en: "Quote" },
  portrait: { tr: "Portre", en: "Portrait" },
  stage: { tr: "Aşama", en: "Stage" },
  doing: { tr: "Ne yapıyor", en: "Doing" },
  sentiment: { tr: "Duygu", en: "Sentiment" },
  opportunity: { tr: "Fırsat", en: "Opportunity" },
  media: { tr: "Görsel", en: "Image" },
  alt: { tr: "Alternatif metin", en: "Alt text" },
  caption: { tr: "Alt yazı", en: "Caption" },
  cite: { tr: "Kaynak", en: "Source" },
  note: { tr: "Not", en: "Note" },
  value: { tr: "Değer", en: "Value" },
  href: { tr: "Profil linki", en: "Profile link" },
  /* the diagram beside a section */
  asideDiagram: { tr: "Çizim", en: "Diagram" },
  picker: { tr: "Üst çubuktaki seçici", en: "Picker in the top bar" },
  tabs: { tr: "Sekmeler", en: "Tabs" },
  menuTitle: { tr: "Yan menü başlığı", en: "Side menu title" },
  menu: { tr: "Yan menü", en: "Side menu" },
  groups: { tr: "Sütun başlıkları", en: "Column labels" },
  sources: { tr: "Giriş noktaları", en: "Entry points" },
  target: { tr: "Hedef ürün", en: "Target product" },
  edge: { tr: "Bağlantı etiketi", en: "Connector label" },
  /* a project's hero */
  stats: { tr: "Rakamlar", en: "Figures" },
  people: { tr: "Ekipteki kişiler", en: "People on the team" },
  /* home page: roots and capabilities */
  productYears: { tr: "Büyük rakam", en: "Big figure" },
  carryOver: { tr: "Kazanımlar", en: "Carry-overs" },
  awards: { tr: "Ödüller", en: "Awards" },
  year: { tr: "Yıl", en: "Year" },
  result: { tr: "Derece", en: "Result" },
  education: { tr: "Eğitim", en: "Education" },
  degree: { tr: "Bölüm", en: "Degree" },
  school: { tr: "Okul", en: "School" },
  period: { tr: "Yıllar", en: "Years" },
  skills: { tr: "Yetkinlik grupları", en: "Capability groups" },
  group: { tr: "Grup adı", en: "Group name" },
  languages: { tr: "Diller", en: "Languages" },
  level: { tr: "Seviye", en: "Level" },
};

/** Name of one item of a list, by the list's key. */
export const ITEM_NAMES: Readonly<Record<string, Words>> = {
  paragraphs: { tr: "Paragraf", en: "Paragraph" },
  items: { tr: "Öğe", en: "Item" },
  steps: { tr: "Adım", en: "Step" },
  stages: { tr: "Aşama", en: "Stage" },
  cells: { tr: "Hücre", en: "Cell" },
  bars: { tr: "Çubuk", en: "Bar" },
  nodes: { tr: "Adım", en: "Step" },
  units: { tr: "Birim", en: "Unit" },
  columns: { tr: "Sütun başlığı", en: "Column heading" },
  rows: { tr: "Satır", en: "Row" },
  goals: { tr: "Hedef", en: "Goal" },
  frustrations: { tr: "Sorun", en: "Pain point" },
  lines: { tr: "Satır", en: "Line" },
  panels: { tr: "Panel", en: "Panel" },
  scales: { tr: "Renk skalası", en: "Colour scale" },
  roles: { tr: "Rol rengi", en: "Role colour" },
  swatches: { tr: "Renk", en: "Colour" },
  annotations: { tr: "İşaret", en: "Marker" },
  tabs: { tr: "Sekme", en: "Tab" },
  menu: { tr: "Menü öğesi", en: "Menu item" },
  sources: { tr: "Giriş noktası", en: "Entry point" },
  stats: { tr: "Rakam", en: "Figure" },
  people: { tr: "Kişi", en: "Person" },
  carryOver: { tr: "Kazanım", en: "Carry-over" },
  awards: { tr: "Ödül", en: "Award" },
  skills: { tr: "Yetkinlik grubu", en: "Capability group" },
  languages: { tr: "Dil", en: "Language" },
};

/** The `items` of each block kind have a more telling name than "Öğe". */
export const KIND_ITEM_NAMES: Readonly<Record<string, Words>> = {
  list: { tr: "Madde", en: "Entry" },
  cards: { tr: "Kart", en: "Card" },
  columns: { tr: "Sütun", en: "Column" },
  metrics: { tr: "Rakam", en: "Figure" },
  decisions: { tr: "Karar", en: "Decision" },
  personas: { tr: "Persona", en: "Persona" },
  media: { tr: "Görsel", en: "Image" },
  versions: { tr: "Sürüm", en: "Version" },
  legend: { tr: "Not", en: "Note" },
  swatches: { tr: "Renk", en: "Colour" },
};

export const ENUM_LABELS: Readonly<Record<string, Readonly<Record<string, Words>>>> = {
  sentiment: {
    positive: { tr: "Olumlu", en: "Positive" },
    neutral: { tr: "Nötr", en: "Neutral" },
    negative: { tr: "Olumsuz", en: "Negative" },
  },
};

export interface BlockEditorWords {
  heading: string;
  intro: string;
  itemCount: string;
  add: string;
  moveUp: string;
  moveDown: string;
  remove: string;
  actions: string;
  untitled: string;
  image: string;
  imageNone: string;
  /** Name of a block that holds a clip and its steps. */
  clip: string;
}

export const BLOCK_EDITOR: Readonly<Record<CmsLocale, BlockEditorWords>> = {
  tr: {
    heading: "İçerik blokları",
    intro: "Bir öğeyi açıp metnini ya da görselini değiştir. Blokların düzeni kodda kalır.",
    itemCount: "{count} öğe",
    add: "{item} ekle",
    moveUp: "Yukarı taşı",
    moveDown: "Aşağı taşı",
    remove: "Sil",
    actions: "{item} {n}: işlemler",
    untitled: "Boş",
    image: "Görsel",
    imageNone: "Görsel seçilmedi",
    clip: "Video ve adımlar",
  },
  en: {
    heading: "Content blocks",
    intro: "Open an item to change its copy or image. The blocks' layout stays in code.",
    itemCount: "{count} items",
    add: "Add {item}",
    moveUp: "Move up",
    moveDown: "Move down",
    remove: "Delete",
    actions: "{item} {n}: actions",
    untitled: "Empty",
    image: "Image",
    imageNone: "No image selected",
    clip: "Video and steps",
  },
};

const asLocalized = (words: Words | undefined, key: string): Localized => (words ? { tr: words.tr, en: words.en } : { tr: key, en: key });

/** A field's name in both languages; unknown keys fall back to the key itself. */
export function fieldName(key: string): Localized {
  return asLocalized(FIELD_NAMES[key] ?? ITEM_NAMES[key], key);
}

/** The name of one item of the list under `key` in a block of `kind`. */
export function itemName(key: string, kind: string): Localized {
  return asLocalized((key === "items" ? KIND_ITEM_NAMES[kind] : undefined) ?? ITEM_NAMES[key] ?? FIELD_NAMES[key], key);
}

export function kindName(kind: string): Localized {
  return asLocalized(BLOCK_KINDS[kind], kind);
}
