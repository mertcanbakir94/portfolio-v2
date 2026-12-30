"use client";

import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState, type Dispatch, type SetStateAction } from "react";
import { createRoleAction, deleteRoleAction, reorderRolesAction, updateRoleAction } from "@/app/panel/(app)/experience/actions";
import { orderByIds, useUnsavedWarning, withoutErrors, type FieldErrors } from "@/components/panel/home/editing";
import { useRunAction } from "@/components/panel/ui/toast";
import type { ExperienceStrings } from "@/lib/cms/i18n/experience";
import type { ActionFailure } from "@/lib/cms/result";
import type { RoleRecord } from "@/lib/cms/schema";
import { NEW_ROLE_KEY, emptyRole, isSameRole, moveId, type RoleItem } from "./role-model";

/** The URL names the open card: /experience?role=<id> (the panel search links here). */
const ROLE_PARAM = "role";
const NO_ERRORS: FieldErrors = {};

type ByCard<T> = Partial<Record<string, T>>;

export interface RoleEditor {
  items: RoleItem[];
  /** The role being added, while it is not stored yet. */
  newDraft: RoleRecord | undefined;
  /** Key of the open card: a role id, NEW_ROLE_KEY or null. */
  openKey: string | null;
  /** An action is running. */
  pending: boolean;
  /** The role waiting for "delete?" to be confirmed. */
  deleteTarget: RoleItem | undefined;
  /** The values in a card's form: the draft when there are unsaved edits. */
  valuesOf: (item: RoleItem) => RoleRecord;
  isDirty: (item: RoleItem) => boolean;
  isSaving: (key: string) => boolean;
  errorsOf: (key: string) => FieldErrors;
  toggle: (key: string) => void;
  addRole: () => void;
  change: (key: string, role: RoleRecord, path: string) => void;
  save: (key: string) => void;
  discard: (key: string) => void;
  reorder: (ids: string[]) => void;
  move: (id: string, step: -1 | 1) => void;
  askDelete: (id: string) => void;
  cancelDelete: () => void;
  confirmDelete: () => void;
}

/** DOM id of a role card, so the open one can be scrolled into view. */
export function roleCardId(key: string): string {
  return `role-card-${key}`;
}

function withoutKey<T>(record: ByCard<T>, key: string): ByCard<T> {
  return Object.fromEntries(Object.entries(record).filter(([entry]) => entry !== key));
}

/** State that starts from a prop and starts over whenever the server sends a new value. */
function useServerState<T>(value: T): [T, Dispatch<SetStateAction<T>>] {
  const [state, setState] = useState(value);
  const [source, setSource] = useState(value);
  if (value !== source) {
    setSource(value);
    setState(value);
  }
  return [state, setState];
}

/** Keep the address bar in step with the open card, without asking the server for the page again. */
function showInUrl(roleId: string | null): void {
  const url = new URL(window.location.href);
  if (roleId) url.searchParams.set(ROLE_PARAM, roleId);
  else url.searchParams.delete(ROLE_PARAM);
  window.history.replaceState(null, "", url);
}

/** A card opened or closed on this page, with the ?role= value written for it (null: no parameter). */
interface OpenChoice {
  key: string | null;
  param: string | null;
}

/**
 * Which card is open, one at a time: what was last opened here, else the role named in the URL, else the
 * role that was first when the page loaded. A ?role= that changes from outside (the panel search) wins again.
 */
function useOpenCard(items: readonly RoleItem[]): [string | null, (key: string | null) => void] {
  const param = useSearchParams()?.get(ROLE_PARAM) ?? null;
  const [firstKey] = useState<string | null>(() => items[0]?.id ?? null);
  const [choice, setChoice] = useState<OpenChoice | null>(null);
  const [seenParam, setSeenParam] = useState(param);
  if (param !== seenParam) {
    setSeenParam(param);
    if (choice && choice.param !== param) setChoice(null);
  }
  const urlKey = items.some((item) => item.id === param) ? param : firstKey;
  const openKey = choice ? choice.key : urlKey;

  // the first card is open by default: only a card someone asked for moves the page
  const wasAskedFor = choice !== null || openKey === param;
  useEffect(() => {
    const card = openKey && wasAskedFor ? document.getElementById(roleCardId(openKey)) : null;
    if (!card) return;
    // The card above may have just closed and pulled this one up. "nearest" leaves a card that is taller than
    // the screen where it is, so a top that went under the bar is brought back explicitly.
    const isTopHidden = card.getBoundingClientRect().top < parseFloat(getComputedStyle(card).scrollMarginTop);
    card.scrollIntoView({ block: isTopHidden ? "start" : "nearest" });
  }, [openKey, wasAskedFor]);

  const open = useCallback((key: string | null): void => {
    const nextParam = key === NEW_ROLE_KEY ? null : key;
    setChoice({ key, param: nextParam });
    showInUrl(nextParam);
  }, []);
  return [openKey, open];
}

/** State and actions of "Deneyim": the list, the open card, unsaved drafts per card and their field errors. */
export function useRoleEditor(roles: RoleItem[], s: ExperienceStrings): RoleEditor {
  const { pending, run } = useRunAction();
  const [items, setItems] = useServerState(roles);
  const [openKey, open] = useOpenCard(items);
  const [drafts, setDrafts] = useState<ByCard<RoleRecord>>({});
  const [errors, setErrors] = useState<ByCard<FieldErrors>>({});
  const [savingKey, setSavingKey] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const newDraft = drafts[NEW_ROLE_KEY];
  const isDirty = (item: RoleItem): boolean => {
    const draft = drafts[item.id];
    return draft !== undefined && !isSameRole(draft, item.data);
  };
  const hasNewContent = newDraft !== undefined && !isSameRole(newDraft, emptyRole());
  useUnsavedWarning(hasNewContent || items.some(isDirty));

  const forget = (key: string): void => {
    setDrafts((current) => withoutKey(current, key));
    setErrors((current) => withoutKey(current, key));
  };

  const change = (key: string, role: RoleRecord, path: string): void => {
    setDrafts((current) => ({ ...current, [key]: role }));
    setErrors((current) => {
      const cardErrors = current[key];
      return cardErrors ? { ...current, [key]: withoutErrors(cardErrors, path) } : current;
    });
  };

  const addRole = (): void => {
    setDrafts((current) => (current[NEW_ROLE_KEY] ? current : { ...current, [NEW_ROLE_KEY]: emptyRole() }));
    open(NEW_ROLE_KEY);
  };

  const discard = (key: string): void => {
    forget(key);
    if (key === NEW_ROLE_KEY) open(null);
  };

  const save = (key: string): void => {
    const role = drafts[key];
    if (!role || pending) return;
    setSavingKey(key);
    const onFailure = (failure: ActionFailure): void => setErrors((current) => ({ ...current, [key]: failure.fieldErrors ?? NO_ERRORS }));
    if (key === NEW_ROLE_KEY) {
      const onCreated = (item: RoleItem): void => {
        setItems((current) => [item, ...current]);
        setDrafts((current) => {
          const typed = current[NEW_ROLE_KEY];
          const rest = withoutKey(current, NEW_ROLE_KEY);
          return typed && typed !== role ? { ...rest, [item.id]: typed } : rest; // what was typed while saving becomes an edit of the stored role
        });
        setErrors((current) => withoutKey(current, NEW_ROLE_KEY));
        open(item.id);
      };
      run(() => createRoleAction(role), { success: s.created, onSuccess: onCreated, onFailure });
      return;
    }
    const onUpdated = (item: RoleItem): void => {
      setItems((current) => current.map((entry) => (entry.id === key ? item : entry)));
      setDrafts((current) => (current[key] === role ? withoutKey(current, key) : current)); // keep what was typed while saving
      setErrors((current) => withoutKey(current, key));
    };
    const openedAt = items.find((entry) => entry.id === key)?.updatedAt ?? "";
    run(() => updateRoleAction(key, role, openedAt), { success: s.saved, onSuccess: onUpdated, onFailure });
  };

  const reorder = (ids: string[]): void => {
    if (pending) return; // one change at a time: the list goes back to its place until the running action ends
    const previous = items;
    setItems(orderByIds(items, ids)); // show the new order at once; put the old one back if the save fails
    // A failed save, a dropped connection included, puts the old order back.
    run(() => reorderRolesAction(ids), { success: s.reordered, onSuccess: setItems, onFailure: () => setItems(previous) });
  };

  const confirmDelete = (): void => {
    if (!deleteId) return;
    const id = deleteId;
    const onDeleted = (): void => {
      setItems((current) => current.filter((entry) => entry.id !== id));
      forget(id);
      setDeleteId(null);
      if (openKey === id) open(null);
    };
    run(() => deleteRoleAction(id), { success: s.deleted, onSuccess: onDeleted, onFailure: () => setDeleteId(null) });
  };

  return {
    items,
    newDraft,
    openKey,
    pending,
    deleteTarget: items.find((item) => item.id === deleteId),
    valuesOf: (item) => drafts[item.id] ?? item.data,
    isDirty,
    isSaving: (key) => pending && savingKey === key,
    errorsOf: (key) => errors[key] ?? NO_ERRORS,
    toggle: (key) => open(openKey === key ? null : key),
    addRole,
    change,
    save,
    discard,
    reorder,
    move: (id, step) => reorder(moveId(items.map((item) => item.id), id, step)),
    askDelete: setDeleteId,
    cancelDelete: () => setDeleteId(null),
    confirmDelete,
  };
}
