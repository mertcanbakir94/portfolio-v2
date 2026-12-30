"use client";

import { useRouter } from "next/navigation";
import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from "react";
import {
  faArrowTurnDown,
  faBriefcase,
  faClockRotateLeft,
  faFileLines,
  faFolderOpen,
  faLayerGroup,
  faMagnifyingGlass,
} from "@fortawesome/free-solid-svg-icons";
import { cx } from "@/components/panel/ui/cx";
import { Icon, type IconDefinition } from "@/components/panel/ui/icon";
import { Dialog } from "@/components/panel/ui/overlay";
import { Kbd, useModKey } from "@/components/panel/ui/tooltip";
import { usePanel } from "./panel-context";
import {
  RECENT_KEY,
  buildSections,
  flatten,
  move,
  parseRecent,
  pushRecent,
  type CommandItem,
  type MoveKey,
  type SearchEntry,
  type SearchGroup,
} from "./command-model";

const GROUP_ICONS: Record<SearchGroup, IconDefinition> = {
  recent: faClockRotateLeft,
  pages: faFileLines,
  projects: faFolderOpen,
  roles: faBriefcase,
  homeSections: faLayerGroup,
};

const MOVE_KEYS = new Set<string>(["ArrowDown", "ArrowUp", "Home", "End"]);

function readRecent(): SearchEntry[] {
  try {
    return parseRecent(window.localStorage.getItem(RECENT_KEY));
  } catch {
    return []; // storage blocked (private mode): the menu works without a recent list
  }
}

function writeRecent(list: SearchEntry[]): void {
  try {
    window.localStorage.setItem(RECENT_KEY, JSON.stringify(list));
  } catch {
    // storage blocked or full: losing the recent list is harmless
  }
}

/**
 * ⌘K command menu: grouped results with icons, arrow keys move the highlight,
 * Enter opens it. With an empty query it lists recently opened items and every page.
 */
export function CommandMenu({ index }: { index: SearchEntry[] }) {
  const { t, href, lang } = usePanel();
  const router = useRouter();
  const mod = useModKey();
  const listId = useId();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [recent, setRecent] = useState<SearchEntry[]>([]);
  const [active, setActive] = useState(0);
  // Scrolling the list under a resting mouse fires pointermove; only real movement may move the highlight.
  const lastPointer = useRef<{ x: number; y: number } | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // showModal() moves focus to the dialog's first button after React's autoFocus ran; put it back on the field.
  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setRecent(readRecent());
        setOpen(true);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const sections = useMemo(() => buildSections(index, recent, query), [index, recent, query]);
  const items = useMemo(() => flatten(sections), [sections]);
  const current: CommandItem | undefined = items[active];

  useEffect(() => {
    if (!current) return;
    document.getElementById(current.id)?.scrollIntoView({ block: "nearest" });
  }, [current]);

  const openMenu = (): void => {
    setRecent(readRecent());
    setOpen(true);
  };

  const close = (): void => {
    setOpen(false);
    setQuery("");
    setActive(0);
  };

  const go = (item: CommandItem): void => {
    const next = pushRecent(recent, item.entry);
    writeRecent(next);
    setRecent(next);
    close();
    router.push(href(item.entry.href));
  };

  const onInputKeyDown = (event: ReactKeyboardEvent<HTMLInputElement>): void => {
    if (MOVE_KEYS.has(event.key)) {
      event.preventDefault();
      setActive((position) => move(position, items.length, event.key as MoveKey));
    }
  };

  const groupLabel = (group: SearchGroup): string => t.search[group];

  return (
    <>
      <button
        type="button"
        onClick={openMenu}
        className="field-shell flex h-9 items-center gap-2 px-2.5 text-left text-paragraph-sm text-text-soft-400"
      >
        <Icon icon={faMagnifyingGlass} className="text-icon-sub-600" />
        <span className="flex-1">{t.search.placeholder}</span>
        <span className="flex gap-0.5" aria-hidden>
          <Kbd>{mod}</Kbd>
          <Kbd>K</Kbd>
        </span>
      </button>
      <Dialog
        open={open}
        onClose={close}
        title={t.search.title}
        description={t.search.hint}
        closeLabel={t.actions.close}
        footer={
          <p className="flex w-full flex-wrap items-center gap-x-4 gap-y-1 text-paragraph-xs text-text-sub-600" aria-hidden>
            <span className="flex items-center gap-1.5">
              <Kbd>↑</Kbd>
              <Kbd>↓</Kbd>
              {t.search.keys.navigate}
            </span>
            <span className="flex items-center gap-1.5">
              <Kbd>
                <Icon icon={faArrowTurnDown} className="size-2.5 rotate-90" />
              </Kbd>
              {t.search.keys.open}
            </span>
            <span className="flex items-center gap-1.5">
              <Kbd>esc</Kbd>
              {t.search.keys.close}
            </span>
          </p>
        }
      >
        <form
          role="search"
          onSubmit={(event) => {
            event.preventDefault();
            if (current) go(current);
          }}
        >
          <label className="field-shell flex h-10 items-center gap-2 px-3">
            <Icon icon={faMagnifyingGlass} className="text-icon-sub-600" />
            <span className="sr-only">{t.search.title}</span>
            <input
              ref={inputRef}
              type="search"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setActive(0);
              }}
              onKeyDown={onInputKeyDown}
              role="combobox"
              aria-expanded={items.length > 0}
              aria-haspopup="listbox"
              aria-controls={listId}
              aria-activedescendant={current?.id}
              aria-autocomplete="list"
              placeholder={t.search.placeholder}
              className="h-full min-w-0 flex-1 bg-transparent text-paragraph-sm outline-none focus-visible:shadow-none"
            />
          </label>
        </form>

        <p role="status" className={items.length === 0 ? "px-2 pt-6 pb-3 text-center text-paragraph-sm text-text-sub-600" : "sr-only"}>
          {items.length === 0 ? t.search.empty : `${items.length} ${t.search.results.toLocaleLowerCase(lang)}`}
        </p>
        <div id={listId} role="listbox" aria-label={t.search.results} className="mt-3 flex max-h-[min(24rem,55dvh)] flex-col gap-3 overflow-y-auto empty:hidden">
          {sections.map((section) => {
            const headingId = `${listId}-${section.group}`;
            return (
              <div key={section.group} role="group" aria-labelledby={headingId}>
                <p id={headingId} className="px-2 pb-1 text-subheading-2xs text-text-soft-400 uppercase">
                  {groupLabel(section.group)}
                </p>
                {section.items.map((item) => {
                  const selected = current?.id === item.id;
                  return (
                    <div
                      key={item.id}
                      id={item.id}
                      role="option"
                      aria-selected={selected}
                      onPointerMove={(event) => {
                        const last = lastPointer.current;
                        lastPointer.current = { x: event.clientX, y: event.clientY };
                        if (last && last.x === event.clientX && last.y === event.clientY) return;
                        setActive(items.indexOf(item));
                      }}
                      onClick={() => go(item)}
                      className={cx(
                        "flex min-h-10 cursor-pointer items-center gap-3 rounded-8 px-2 text-paragraph-sm transition-ui",
                        selected ? "bg-bg-weak-50 text-text-strong-950" : "text-text-sub-600",
                      )}
                    >
                      <span
                        className={cx(
                          "grid size-7 shrink-0 place-items-center rounded-6 ring-1 ring-stroke-soft-200 transition-ui ring-inset",
                          selected ? "bg-bg-white-0 text-primary-base" : "text-icon-sub-600",
                        )}
                      >
                        <Icon icon={GROUP_ICONS[item.group]} className="size-3.5" />
                      </span>
                      <span className="min-w-0 flex-1 truncate text-text-strong-950">{item.entry.label}</span>
                      {section.group === "recent" ? <span className="shrink-0 text-paragraph-xs text-text-soft-400">{groupLabel(item.entry.group)}</span> : null}
                      <Icon icon={faArrowTurnDown} className={cx("size-3 shrink-0 rotate-90 text-icon-soft-400", selected ? "opacity-100" : "opacity-0")} />
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
      </Dialog>
    </>
  );
}
