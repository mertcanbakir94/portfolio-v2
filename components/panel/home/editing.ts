/* ============================================================
   Small helpers shared by the editors of "Anasayfa" and "Deneyim":
   mapping an action's field errors onto fields, ordering rows by
   id, and the warning before leaving with unsaved edits.
   Client-safe: types only from the content model.
   ============================================================ */
import { useEffect } from "react";
import type { CmsLocale } from "@/lib/cms/schema";

/** Field path ("title.en", "stats.0.value") → message key, as an action failure reports it. */
export type FieldErrors = Record<string, string>;

/** Turns a message key into the text shown under a field (see `fieldMessage` in lib/cms/i18n/common.ts). */
export type MessageFor = (key: string | undefined) => string | undefined;

/** The errors of a localized field at `path` ("title" → "title.tr", "title.en") as messages per language. */
export function localizedErrors(errors: FieldErrors, path: string, messageFor: MessageFor): Partial<Record<CmsLocale, string>> {
  return { tr: messageFor(errors[`${path}.tr`]), en: messageFor(errors[`${path}.en`]) };
}

/** Drop the errors at `path` and below it: that part was edited, so its old messages no longer apply. */
export function withoutErrors(errors: FieldErrors, path: string): FieldErrors {
  const kept = Object.entries(errors).filter(([key]) => key !== path && !key.startsWith(`${path}.`));
  return kept.length === Object.keys(errors).length ? errors : Object.fromEntries(kept);
}

/** The items in the order of `ids`; ids without an item are skipped. */
export function orderByIds<T extends { id: string }>(items: readonly T[], ids: readonly string[]): T[] {
  const byId = new Map(items.map((item) => [item.id, item]));
  return ids.flatMap((id) => {
    const item = byId.get(id);
    return item ? [item] : [];
  });
}

/** Ask before the tab closes or reloads while there are unsaved edits. */
export function useUnsavedWarning(isDirty: boolean): void {
  useEffect(() => {
    if (!isDirty) return;
    const onBeforeUnload = (event: BeforeUnloadEvent): void => {
      event.preventDefault();
      event.returnValue = true; // older browsers show the dialog only when this is set
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [isDirty]);
}
