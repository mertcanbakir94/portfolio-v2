/**
 * Column guides for a dark, edge-to-edge panel (`.panel.contain`).
 * Draws the site's layout columns exactly: 6 on phone/tablet, 12 from lg,
 * separated by --gutter, inset by --pad and capped at --container — so they
 * line up with the panel's content. Each column draws both edges, so lines
 * come in pairs around every gutter. They fade out softly at the top and bottom (.grid-lines-fade). The panel must be `isolate`.
 */
const COLUMN_COUNT = 12;
const PHONE_COLUMNS = 6;

export function GridLines() {
  return (
    <div aria-hidden className="grid-lines-fade pointer-events-none absolute inset-0 -z-[1]">
      <div className="mx-auto grid h-full max-w-[var(--container)] grid-cols-6 gap-x-[var(--gutter)] px-[var(--pad)] lg:grid-cols-12">
        {Array.from({ length: COLUMN_COUNT }, (_, i) => (
          <span
            key={i}
            className={`h-full border-x border-white/[0.07] ${i < PHONE_COLUMNS ? "" : "hidden lg:block"}`}
          />
        ))}
      </div>
    </div>
  );
}
