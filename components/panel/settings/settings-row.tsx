import { useId, type ReactNode } from "react";

export interface SettingsRowProps {
  title: string;
  /** One or two sentences that say where the value is used. */
  help: string;
  children: ReactNode;
}

/**
 * One setting: its name and help text on the left, its controls on the right (stacked on narrow screens).
 * The controls form a group named by the title, so "Türkçe" / "English" fields that repeat from row to
 * row are announced with the setting they belong to.
 */
export function SettingsRow({ title, help, children }: SettingsRowProps) {
  const titleId = useId();
  const helpId = useId();
  return (
    <div className="grid grid-cols-1 gap-x-8 gap-y-4 border-b border-stroke-soft-200 py-6 last:border-b-0 lg:grid-cols-[minmax(0,19rem)_minmax(0,1fr)]">
      <div className="min-w-0">
        <h2 id={titleId} className="text-label-sm text-text-strong-950">
          {title}
        </h2>
        <p id={helpId} className="mt-1 text-paragraph-sm text-text-sub-600">
          {help}
        </p>
      </div>
      <div role="group" aria-labelledby={titleId} aria-describedby={helpId} className="flex min-w-0 flex-col gap-4">
        {children}
      </div>
    </div>
  );
}
