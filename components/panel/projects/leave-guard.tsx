"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { usePanel } from "@/components/panel/shell/panel-context";
import { ConfirmDialog } from "@/components/panel/ui/overlay";
import { CLIP_EDITOR } from "@/lib/cms/i18n/clip-editor";
import { PROJECTS } from "@/lib/cms/i18n/projects";

const PRIMARY_BUTTON = 0;

/** The in-app address a click on this link would open, or null when the click should go ahead untouched. */
function guardedTarget(event: MouseEvent): string | null {
  if (event.defaultPrevented || event.button !== PRIMARY_BUTTON || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return null;
  const anchor = event.target instanceof Element ? event.target.closest("a[href]") : null;
  if (!(anchor instanceof HTMLAnchorElement)) return null;
  if (anchor.hasAttribute("download") || (anchor.target !== "" && anchor.target !== "_self")) return null;
  const url = new URL(anchor.href, window.location.href);
  // Other sites are covered by the browser's own "leave page?" prompt; links within this page lose nothing.
  if (url.origin !== window.location.origin || url.pathname === window.location.pathname) return null;
  return `${url.pathname}${url.search}${url.hash}`;
}

/**
 * While the editor has unsaved changes or a video on its way, a click on a panel link (sidebar, breadcrumb) asks
 * before leaving. Closing or reloading the tab is handled by `beforeunload` in the editor;
 * the browser's back button is not intercepted.
 */
export function LeaveGuard({ isDirty, isUploading }: { isDirty: boolean; isUploading: boolean }) {
  const { t, lang } = usePanel();
  const s = PROJECTS[lang].editor.leave;
  const text = isDirty ? s.text : CLIP_EDITOR[lang].leave.text;
  const title = isUploading ? CLIP_EDITOR[lang].leave.title : s.title;
  const isGuarded = isDirty || isUploading;
  const router = useRouter();
  const [target, setTarget] = useState<string | null>(null);

  useEffect(() => {
    if (!isGuarded) return;
    const onClick = (event: MouseEvent): void => {
      const next = guardedTarget(event);
      if (next === null) return;
      event.preventDefault();
      event.stopPropagation(); // the link's own handler must not navigate
      setTarget(next);
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [isGuarded]);

  return (
    <ConfirmDialog
      open={target !== null}
      title={title}
      text={text}
      confirmLabel={isDirty ? s.confirm : CLIP_EDITOR[lang].leave.confirm}
      cancelLabel={s.stay}
      closeLabel={t.actions.close}
      onConfirm={() => {
        if (target !== null) router.push(target);
        setTarget(null);
      }}
      onCancel={() => setTarget(null)}
    />
  );
}
