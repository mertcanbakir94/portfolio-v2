"use client";

import { useId, type ReactNode } from "react";
import { DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors, type Announcements, type DragEndEvent, type UniqueIdentifier } from "@dnd-kit/core";
import { SortableContext, arrayMove, rectSortingStrategy, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { faGripVertical } from "@fortawesome/free-solid-svg-icons";
import { usePanel } from "@/components/panel/shell/panel-context";
import { fill } from "@/lib/cms/i18n";
import { cx } from "./cx";
import { Icon } from "./icon";

const DRAG_START_DISTANCE_PX = 4;

export interface SortableListProps {
  /** Item ids in their current order. */
  ids: string[];
  /** Called with the new order after a drop. */
  onReorder: (ids: string[]) => void;
  /** "grid": equal cells that wrap into rows (also when a wider screen shows them as one column). */
  layout?: "list" | "grid";
  children: ReactNode;
}

/**
 * A list that can be reordered by dragging a handle, or from the keyboard:
 * focus the handle, press Space, move with the arrow keys, press Space to drop.
 */
export function SortableList({ ids, onReorder, layout = "list", children }: SortableListProps) {
  const contextId = useId();
  const { t } = usePanel();

  // What a screen reader hears while an item is moved from the keyboard, in the panel language.
  const place = (id: UniqueIdentifier | undefined): { position: number; total: number } => ({ position: ids.indexOf(String(id)) + 1, total: ids.length });
  const announcements: Announcements = {
    onDragStart: ({ active }) => fill(t.sort.pickedUp, place(active.id)),
    onDragOver: ({ active, over }) => (over && over.id !== active.id ? fill(t.sort.moved, place(over.id)) : undefined),
    onDragEnd: ({ active, over }) => fill(t.sort.dropped, place(over?.id ?? active.id)),
    onDragCancel: () => t.sort.cancelled,
  };
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: DRAG_START_DISTANCE_PX } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const onDragEnd = (event: DragEndEvent): void => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const from = ids.indexOf(String(active.id));
    const to = ids.indexOf(String(over.id));
    if (from < 0 || to < 0) return;
    onReorder(arrayMove(ids, from, to));
  };

  return (
    <DndContext
      id={contextId}
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={onDragEnd}
      accessibility={{ announcements, screenReaderInstructions: { draggable: t.sort.instructions } }}
    >
      <SortableContext items={ids} strategy={layout === "grid" ? rectSortingStrategy : verticalListSortingStrategy}>
        {children}
      </SortableContext>
    </DndContext>
  );
}

export interface SortableItemProps {
  id: string;
  /** Accessible name of the drag handle, e.g. "Tovivu: sırayı değiştirmek için sürükle". */
  handleLabel: string;
  /** The element to render for the item: "div" (default), "li" or "tr". */
  as?: "div" | "li" | "tr";
  className?: string;
  /** Receives the drag handle to place inside the row. */
  children: (handle: ReactNode) => ReactNode;
}

export function SortableItem({ id, handleLabel, as: Element = "div", className, children }: SortableItemProps) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id });
  const handle = (
    <button
      ref={setActivatorNodeRef}
      type="button"
      aria-label={handleLabel}
      title={handleLabel}
      className="grid size-7 shrink-0 cursor-grab touch-none place-items-center rounded-6 text-icon-soft-400 transition-ui hover:bg-bg-weak-50 hover:text-icon-strong-950 active:cursor-grabbing"
      {...attributes}
      {...listeners}
    >
      <Icon icon={faGripVertical} />
    </button>
  );
  return (
    <Element
      ref={setNodeRef as never}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={cx(className, isDragging && "relative z-10 opacity-80 shadow-regular-md")}
    >
      {children(handle)}
    </Element>
  );
}
