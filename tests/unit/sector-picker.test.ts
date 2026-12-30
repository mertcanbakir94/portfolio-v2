import { describe, expect, it } from "vitest";
import { filterOptions, foldForSearch } from "@/components/panel/ui/combobox";
import { industryChoices } from "@/components/panel/projects/industry-options";
import { INDUSTRIES, INDUSTRY_LABEL } from "@/lib/work-types";

const industries = INDUSTRIES.map((id) => ({ id, label: INDUSTRY_LABEL[id] }));

describe("sector picker", () => {
  it("folds Turkish letters and accents for search", () => {
    expect(foldForSearch("İnşaat")).toBe("insaat");
    expect(foldForSearch("IŞIK")).toBe("isik");
    expect(foldForSearch("Yapay zekâ")).toBe("yapay zeka");
  });

  it("sorts by name in the panel language and keeps Other last", () => {
    const tr = industryChoices(industries, "tr");
    expect(tr).toHaveLength(INDUSTRIES.length);
    expect(tr.at(-1)?.value).toBe("other");
    const labels = tr.slice(0, -1).map((option) => option.label);
    expect(labels).toEqual([...labels].sort(new Intl.Collator("tr", { sensitivity: "base" }).compare));
    expect(industryChoices(industries, "en")[0]?.label).toBe("Agriculture");
  });

  it("finds a sector by either language, without diacritics", () => {
    const tr = industryChoices(industries, "tr");
    expect(filterOptions(tr, "saglik").map((o) => o.value)).toEqual(["healthcare"]);
    expect(filterOptions(tr, "health").map((o) => o.value)).toEqual(["healthcare"]);
    expect(filterOptions(tr, "insaat").map((o) => o.value)).toEqual(["construction"]);
    expect(filterOptions(tr, "zzz")).toEqual([]);
    expect(filterOptions(tr, "  ")).toHaveLength(tr.length);
  });

  it("has unique labels in both languages", () => {
    for (const lang of ["tr", "en"] as const) {
      const labels = INDUSTRIES.map((id) => INDUSTRY_LABEL[id][lang]);
      expect(new Set(labels).size).toBe(labels.length);
    }
  });
});
