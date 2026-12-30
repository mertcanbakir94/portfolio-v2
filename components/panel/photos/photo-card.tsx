"use client";

import { MediaThumb } from "@/components/panel/media/media-thumb";
import { usePanel } from "@/components/panel/shell/panel-context";
import { Badge } from "@/components/panel/ui/display";
import { cx } from "@/components/panel/ui/cx";
import { fill } from "@/lib/cms/i18n";
import { PHOTOS_PAGE } from "@/lib/cms/i18n/photos";
import { sizedImageUrl } from "@/lib/image-sizes";
import { lacksDetails, photoName, shapeOf, stateOf, type PhotoItem } from "./photo-model";

const THUMB_WIDTH = 640;

export interface PhotoCardProps {
  item: PhotoItem;
  /** Its editor holds edits that are not saved. */
  isDirty: boolean;
  onOpen: () => void;
}

/** One photo, whole and in its own shape. The entire card opens its details. */
export function PhotoCard({ item, isDirty, onOpen }: PhotoCardProps) {
  const { lang } = usePanel();
  const s = PHOTOS_PAGE[lang];
  const { photo } = item;
  const name = photoName(photo, lang);
  const state = stateOf(item);

  return (
    <li className="group relative flex min-w-0 flex-col gap-3">
      <div className="relative aspect-[4/3] overflow-hidden rounded-12 border border-stroke-soft-200 bg-bg-weak-50 transition-ui group-hover:border-stroke-sub-300">
        <div className={cx("size-full", state === "hidden" && "opacity-50")}>
          <MediaThumb url={sizedImageUrl(photo.src, THUMB_WIDTH)} mime="image/jpeg" placeholderLabel={s.card.noPreview} />
        </div>
        {isDirty || lacksDetails(photo) ? (
          <Badge tone="warning" dot={isDirty} className="absolute right-2.5 bottom-2.5 shadow-regular-xs">
            {isDirty ? s.card.unsaved : s.card.details}
          </Badge>
        ) : null}
      </div>
      <div className="min-w-0">
        <button
          type="button"
          aria-label={fill(s.card.edit, { name: name || s.card.untitled })}
          onClick={onOpen}
          title={name}
          className={cx("block max-w-full truncate rounded-4 text-left text-label-sm after:absolute after:inset-0 after:rounded-12", name ? "text-text-strong-950" : "text-text-sub-600")}
        >
          {name || s.card.untitled}
        </button>
        <p className="truncate text-paragraph-xs text-text-sub-600">
          {s.card[shapeOf(photo)]} · {s.card[state]}
        </p>
      </div>
    </li>
  );
}
