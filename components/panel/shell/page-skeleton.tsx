"use client";

import { faSpinner } from "@fortawesome/free-solid-svg-icons";
import { cx } from "@/components/panel/ui/cx";
import { Icon } from "@/components/panel/ui/icon";
import { usePanel } from "./panel-context";

function Bone({ className }: { className?: string }) {
  return <span className={cx("block animate-pulse rounded-6 bg-bg-weak-50", className)} />;
}

const ROWS = [0, 1, 2, 3, 4];

/**
 * Shown while a panel page loads: the page header, a tab strip and a card of rows in
 * grey, so the layout does not jump when the content arrives. Screen readers hear
 * one "loading" line instead of the shapes.
 */
export function PageSkeleton() {
  const { t } = usePanel();
  return (
    <div aria-busy="true">
      <p role="status" className="sr-only">
        {t.states.loading}
      </p>
      <div aria-hidden>
        <header className="flex min-h-22 items-center gap-4 border-b border-stroke-soft-200 px-4 py-5 sm:px-8">
          <span className="grid size-12 shrink-0 place-items-center rounded-full border border-stroke-soft-200 text-icon-soft-400">
            <Icon icon={faSpinner} className="animate-spin" />
          </span>
          <div className="flex flex-1 flex-col gap-2">
            <Bone className="h-5 w-40" />
            <Bone className="h-4 w-72 max-w-full" />
          </div>
          <Bone className="hidden h-10 w-28 rounded-10 sm:block" />
        </header>
        <div className="flex flex-col gap-6 px-4 py-6 sm:px-8">
          <div className="flex gap-6 border-b border-stroke-soft-200 pb-3">
            <Bone className="h-4 w-16" />
            <Bone className="h-4 w-24" />
            <Bone className="h-4 w-14" />
          </div>
          <div className="rounded-16 border border-stroke-soft-200 shadow-regular-xs">
            {ROWS.map((row) => (
              <div key={row} className="flex items-center gap-4 border-b border-stroke-soft-200 px-4 py-4 last:border-b-0">
                <Bone className="size-10 shrink-0 rounded-10" />
                <div className="flex flex-1 flex-col gap-2">
                  <Bone className={cx("h-4", row % 2 ? "w-48" : "w-64", "max-w-full")} />
                  <Bone className="h-3 w-32" />
                </div>
                <Bone className="hidden h-5 w-16 rounded-full sm:block" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
