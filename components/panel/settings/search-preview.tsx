import { hostOf, truncate } from "./model";

export interface SearchPreviewProps {
  /** Accessible name of the preview. */
  label: string;
  siteName: string;
  url: string;
  /** Language of the previewed page, shown in the address line ("mertcanbakir.com › tr"). */
  locale: string;
  title: string;
  description: string;
  titleLimit: number;
  descriptionLimit: number;
  /** Shown when both the title and the description are empty. */
  emptyText: string;
}

/** Roughly how the home page shows up in a search result: site, address, title, description. */
export function SearchPreview({ label, siteName, url, locale, title, description, titleLimit, descriptionLimit, emptyText }: SearchPreviewProps) {
  const isEmpty = !title.trim() && !description.trim();
  return (
    <figure aria-label={label} className="rounded-12 bg-bg-weak-50 p-4">
      <div className="flex items-center gap-3">
        <span aria-hidden className="grid size-7 shrink-0 place-items-center rounded-full bg-bg-strong-950 text-label-xs text-text-white-0">
          {siteName.trim().charAt(0).toLocaleUpperCase("tr")}
        </span>
        <div className="min-w-0">
          <p className="truncate text-label-sm text-text-strong-950">{siteName}</p>
          <p className="truncate text-paragraph-xs text-text-sub-600">
            {hostOf(url)} › {locale}
          </p>
        </div>
      </div>
      {isEmpty ? (
        <p className="mt-3 text-paragraph-sm text-text-sub-600">{emptyText}</p>
      ) : (
        <>
          <p className="mt-2 text-label-lg break-words text-information-dark">{truncate(title, titleLimit)}</p>
          <p className="mt-1 text-paragraph-sm break-words text-text-sub-600">{truncate(description, descriptionLimit)}</p>
        </>
      )}
    </figure>
  );
}
