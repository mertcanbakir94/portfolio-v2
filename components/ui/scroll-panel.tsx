import type { ReactNode } from "react";
import { DARK_SURFACE } from "@/lib/color";
import { GridLines } from "@/components/ui/grid-lines";

interface ScrollPanelProps {
  children: ReactNode;
  id?: string;
  labelledBy?: string;
  className?: string;
}

/**
 * Full-width dark panel section. Carries the hero's column guides so every dark
 * section shares the same grid texture (the panel class list must include `isolate`).
 */
export function ScrollPanel({ children, id, labelledBy, className = "" }: ScrollPanelProps) {
  return (
    <section id={id} aria-labelledby={labelledBy} className={className} {...DARK_SURFACE}>
      <GridLines />
      {children}
    </section>
  );
}
