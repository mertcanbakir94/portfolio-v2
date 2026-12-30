"use client";

import { faMagnifyingGlass } from "@fortawesome/free-solid-svg-icons";
import { usePanel } from "@/components/panel/shell/panel-context";
import { Segmented } from "@/components/panel/ui/display";
import { SelectField, TextField, type SelectOption } from "@/components/panel/ui/form";
import { fill } from "@/lib/cms/i18n";
import { MEDIA } from "@/lib/cms/i18n/media";
import { MEDIA_TYPE_FILTERS, SITE_WIDE, TYPE_FILTER_MIME, TYPE_LABELS, type MediaFilters, type MediaTypeFilter, type MediaViewMode, type ProjectOption } from "./model";

export interface MediaFiltersBarProps {
  filters: MediaFilters;
  projects: readonly ProjectOption[];
  onChange: (change: Partial<MediaFilters>) => void;
}

/** Search by file name, project and type selects, and the grid / list switch. */
export function MediaFiltersBar({ filters, projects, onChange }: MediaFiltersBarProps) {
  const { lang } = usePanel();
  const s = MEDIA[lang].filters;

  const projectOptions: SelectOption[] = [
    { value: "", label: s.projectAll },
    ...projects.map((project) => ({ value: project.slug, label: fill(s.projectValue, { name: project.title }) })),
    { value: SITE_WIDE, label: s.projectSite },
  ];
  const typeOptions: SelectOption[] = [
    { value: "", label: s.typeAll },
    ...MEDIA_TYPE_FILTERS.map((type) => ({ value: type, label: fill(s.typeValue, { name: TYPE_LABELS[TYPE_FILTER_MIME[type]] }) })),
  ];

  return (
    <search className="flex flex-wrap items-center gap-3">
      <TextField
        type="search"
        label={s.searchLabel}
        hideLabel
        icon={faMagnifyingGlass}
        placeholder={s.search}
        value={filters.q}
        onChange={(q) => onChange({ q })}
        autoComplete="off"
        fieldClassName="w-full sm:w-70"
      />
      <SelectField label={s.project} hideLabel value={filters.project} options={projectOptions} onChange={(project) => onChange({ project })} fieldClassName="w-full sm:w-50" />
      <SelectField
        label={s.type}
        hideLabel
        value={filters.type}
        options={typeOptions}
        onChange={(type) => onChange({ type: type as MediaTypeFilter | "" })}
        fieldClassName="w-full sm:w-42"
      />
      <Segmented<MediaViewMode>
        label={s.view}
        value={filters.view}
        onChange={(view) => onChange({ view })}
        options={[
          { value: "grid", label: s.grid },
          { value: "list", label: s.list },
        ]}
        className="sm:ml-auto"
      />
    </search>
  );
}
