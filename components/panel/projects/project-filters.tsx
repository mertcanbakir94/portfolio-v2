"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState, useTransition } from "react";
import { faMagnifyingGlass } from "@fortawesome/free-solid-svg-icons";
import { usePanel } from "@/components/panel/shell/panel-context";
import { Segmented } from "@/components/panel/ui/display";
import { ComboboxField } from "@/components/panel/ui/combobox";
import { TextField } from "@/components/panel/ui/form";
import { PROJECTS } from "@/lib/cms/i18n/projects";
import { SEARCH_MAX_LENGTH, projectListPath } from "@/lib/cms/projects-editor";
import type { ProjectQuery } from "@/lib/cms/services/projects";
import { industryChoices } from "./industry-options";
import type { IndustryOption } from "./types";

const SEARCH_DEBOUNCE_MS = 300;
const STATUS_VALUES = ["all", "published", "archived"] as const;

export interface ProjectFiltersProps {
  query: ProjectQuery;
  industries: IndustryOption[];
}

/** Status, search and industry: each change is written to the URL, so a filtered list can be shared or reloaded. */
export function ProjectFilters({ query, industries }: ProjectFiltersProps) {
  const { lang, href, t } = usePanel();
  const s = PROJECTS[lang].list;
  const router = useRouter();
  const [, startTransition] = useTransition();
  const [text, setText] = useState(query.q);
  /** The search the URL last reported, and the searches sent to it that it has not reported back yet (oldest first). */
  const [seenQ, setSeenQ] = useState(query.q);
  const [pendingQ, setPendingQ] = useState<string[]>([]);

  if (seenQ !== query.q) {
    setSeenQ(query.q);
    const answered = pendingQ.lastIndexOf(query.q);
    if (answered >= 0) {
      // The URL caught up with something typed here; whatever was typed since stays in the field.
      setPendingQ(pendingQ.slice(answered + 1));
    } else {
      // The search changed from outside (for example "Filtreleri temizle"): follow it.
      setPendingQ([]);
      setText(query.q);
    }
  }

  const go = useCallback(
    (next: Partial<ProjectQuery>) => {
      startTransition(() => router.replace(href(projectListPath({ ...query, ...next, page: 1 })), { scroll: false }));
    },
    [href, query, router],
  );

  const lastAsked = pendingQ.at(-1) ?? query.q;

  useEffect(() => {
    const next = text.trim();
    if (next === lastAsked) return;
    const timer = setTimeout(() => {
      setPendingQ((current) => [...current, next]);
      go({ q: next });
    }, SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [go, lastAsked, text]);

  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <Segmented
        label={s.filters.status}
        value={query.status}
        onChange={(status) => go({ status, q: lastAsked })}
        options={STATUS_VALUES.map((value) => ({ value, label: s.filters[value] }))}
      />
      <div className="flex w-full flex-wrap gap-3 sm:w-auto">
        <TextField
          type="search"
          label={s.filters.searchLabel}
          hideLabel
          icon={faMagnifyingGlass}
          placeholder={s.filters.search}
          value={text}
          onChange={setText}
          maxLength={SEARCH_MAX_LENGTH}
          fieldClassName="w-full sm:w-70"
        />
        <ComboboxField
          label={s.filters.industry}
          hideLabel
          value={query.industry}
          onChange={(value) => go({ industry: industries.find((option) => option.id === value)?.id ?? "all", q: lastAsked })}
          options={[{ value: "all", label: s.filters.allIndustries }, ...industryChoices(industries, lang)]}
          searchPlaceholder={t.picker.search}
          clearLabel={t.picker.clear}
          emptyText={t.picker.empty}
          fieldClassName="w-full sm:w-50"
        />
      </div>
    </div>
  );
}
