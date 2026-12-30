import { PageSkeleton } from "@/components/panel/shell/page-skeleton";

/** Next.js shows this inside the panel shell while a page's server data loads. */
export default function PanelLoading() {
  return <PageSkeleton />;
}
