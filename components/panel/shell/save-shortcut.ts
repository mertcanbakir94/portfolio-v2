"use client";

import { useEffect } from "react";

/** Forms that ⌘S / Ctrl+S may submit carry this attribute. */
export const SAVE_SHORTCUT_ATTR = "data-save-shortcut";

function submitterOf(form: HTMLFormElement): HTMLButtonElement | null {
  const inside = form.querySelector<HTMLButtonElement>('button[type="submit"]');
  if (inside) return inside;
  return form.id ? document.querySelector<HTMLButtonElement>(`button[type="submit"][form="${CSS.escape(form.id)}"]`) : null;
}

/** The form to save: the marked form around the focused field, else the page's only marked form. */
function targetForm(): HTMLFormElement | null {
  const focused = document.activeElement?.closest<HTMLFormElement>(`form[${SAVE_SHORTCUT_ATTR}]`);
  if (focused) return focused;
  // A modal (confirm, search) is open: never save the form hidden behind it.
  if (document.querySelector("dialog[open]")) return null;
  const marked = document.querySelectorAll<HTMLFormElement>(`form[${SAVE_SHORTCUT_ATTR}]`);
  return marked.length === 1 ? marked[0] : null;
}

/**
 * ⌘S / Ctrl+S saves the form being edited, through its own submit button, so the
 * usual validation, toast and "nothing to save" state apply. Screens that handle the
 * shortcut themselves (the project editor) call preventDefault first and are left alone.
 * The browser's "Save page" dialog never opens inside the panel.
 */
export function useSaveShortcut(): void {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if (!(event.metaKey || event.ctrlKey) || event.altKey || event.key.toLowerCase() !== "s") return;
      if (event.defaultPrevented) return;
      event.preventDefault();
      const form = targetForm();
      if (!form) return;
      const submitter = submitterOf(form);
      if (!submitter || submitter.disabled) return; // nothing changed, or a save is running
      form.requestSubmit(submitter);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);
}
