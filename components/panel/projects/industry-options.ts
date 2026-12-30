import type { ComboboxOption } from "@/components/panel/ui/combobox";
import type { IndustryOption } from "./types";

type Lang = "tr" | "en";

/**
 * The sector list for the panel's pickers: sorted by name in the panel's language, "Other" last.
 * Each option also matches its name in the other language, so "health" finds "Sağlık".
 */
export function industryChoices(industries: IndustryOption[], lang: Lang): ComboboxOption[] {
  const other: Lang = lang === "tr" ? "en" : "tr";
  const collator = new Intl.Collator(lang, { sensitivity: "base" });
  return industries
    .map((option) => ({ value: option.id as string, label: option.label[lang], keywords: [option.label[other], option.id] }))
    .sort((a, b) => (a.value === "other" ? 1 : b.value === "other" ? -1 : collator.compare(a.label, b.label)));
}
