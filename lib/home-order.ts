/* ============================================================
   The order of the home page's sections. The hero opens the page
   and the footer closes it; everything between can be moved in
   the panel ("Anasayfa"). Used by the site, its menus and the
   panel. Client-safe: no imports.
   ============================================================ */

/** The sections that can be moved, in the order the page has until the panel changes it. */
export const HOME_ORDER = ["work", "experience", "roots", "caps", "approach", "photos", "contact"] as const;
export type MovableSectionId = (typeof HOME_ORDER)[number];

function isMovable(id: string): id is MovableSectionId {
  return (HOME_ORDER as readonly string[]).includes(id);
}

/**
 * Every movable section once, in the saved order. A section the saved order does not name (it was added
 * to the site later) goes after the one it follows by default, so it never disappears from the page.
 */
export function homeOrder(saved: readonly string[] = []): MovableSectionId[] {
  const order = [...new Set(saved.filter(isMovable))];
  HOME_ORDER.forEach((id, index) => {
    if (order.includes(id)) return;
    const before = index > 0 ? order.indexOf(HOME_ORDER[index - 1]) : -1;
    order.splice(before + 1, 0, id);
  });
  return order;
}

/** Menu entries in page order, so a menu reads top to bottom whatever order the sections have. */
export function inPageOrder<T extends MovableSectionId>(entries: readonly T[], order: readonly MovableSectionId[]): T[] {
  return [...entries].sort((a, b) => order.indexOf(a) - order.indexOf(b));
}
