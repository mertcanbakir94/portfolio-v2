"use client";
/* ============================================================
   A video is compressed inside the form of its section, so leaving
   that form ends the upload. Everything in the project editor that
   would close the form asks here first.
   ============================================================ */
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import { usePanel } from "@/components/panel/shell/panel-context";
import { ConfirmDialog } from "@/components/panel/ui/overlay";
import { CLIP_EDITOR } from "@/lib/cms/i18n/clip-editor";

export interface UploadGuard {
  /** Videos on their way right now. */
  isBusy: boolean;
  /** Call when an upload starts; the function it returns says it has ended. */
  begin: () => () => void;
  /** Do this now, or after the person agrees to stop the running upload. */
  ask: (action: () => void) => void;
}

const UploadGuardContext = createContext<UploadGuard>({ isBusy: false, begin: () => () => undefined, ask: (action) => action() });

export function useUploadGuard(): UploadGuard {
  return useContext(UploadGuardContext);
}

export function UploadGuardProvider({ children }: { children: ReactNode }) {
  const { t, lang } = usePanel();
  const words = CLIP_EDITOR[lang].leave;
  const [running, setRunning] = useState(0);
  const [waiting, setWaiting] = useState<(() => void) | null>(null);
  const isBusy = running > 0;

  const begin = useCallback(() => {
    let isOver = false;
    setRunning((count) => count + 1);
    return () => {
      if (isOver) return;
      isOver = true;
      setWaiting(null); // nothing left to lose, and what was asked for was worked out before the video arrived
      setRunning((count) => count - 1);
    };
  }, []);

  const ask = useCallback(
    (action: () => void) => {
      if (isBusy) setWaiting(() => action);
      else action();
    },
    [isBusy],
  );

  const guard = useMemo(() => ({ isBusy, begin, ask }), [isBusy, begin, ask]);

  return (
    <UploadGuardContext value={guard}>
      {children}
      <ConfirmDialog
        open={waiting !== null}
        title={words.title}
        text={words.text}
        confirmLabel={words.confirm}
        cancelLabel={words.stay}
        closeLabel={t.actions.close}
        onConfirm={() => {
          waiting?.();
          setWaiting(null);
        }}
        onCancel={() => setWaiting(null)}
      />
    </UploadGuardContext>
  );
}
