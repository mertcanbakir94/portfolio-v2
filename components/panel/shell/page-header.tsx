import type { ReactNode } from "react";
import { cx } from "@/components/panel/ui/cx";
import { Icon, type IconDefinition } from "@/components/panel/ui/icon";

export interface PageHeaderProps {
  icon: IconDefinition;
  title: string;
  description: string;
  /** Buttons on the right: at most one primary action. */
  actions?: ReactNode;
}

/** The title bar of a panel page: icon, page title (the page's h1), one line of description, actions. */
export function PageHeader({ icon, title, description, actions }: PageHeaderProps) {
  return (
    <header className="z-20 flex min-h-22 flex-wrap items-center gap-x-4 gap-y-3 border-b border-stroke-soft-200 bg-bg-white-0 px-4 py-5 sm:px-8 lg:sticky lg:top-0">
      <span className="grid size-12 shrink-0 place-items-center rounded-full border border-stroke-soft-200 text-icon-sub-600 shadow-regular-xs">
        <Icon icon={icon} />
      </span>
      <div className="min-w-0 flex-1 basis-60">
        <h1 className="text-label-lg text-text-strong-950">{title}</h1>
        <p className="text-paragraph-sm text-text-sub-600">{description}</p>
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-3 max-sm:w-full">{actions}</div> : null}
    </header>
  );
}

/** The padded area under the header. */
export function PageBody({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cx("px-4 py-6 sm:px-8", className)}>{children}</div>;
}
