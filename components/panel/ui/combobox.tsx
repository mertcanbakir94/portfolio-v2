"use client";

import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { faCheck, faChevronDown, faMagnifyingGlass, faXmark } from "@fortawesome/free-solid-svg-icons";
import { cx } from "./cx";
import { FieldChrome, describedBy } from "./form";
import { Icon } from "./icon";

/* ============================================================
   A select with a search row: Apex UI "Dropdown" (rounded-16 list,
   8px padding, 36px items, check on the selected one) with the
   "Search" misc item at the top. Replaces the native <select>
   where the list is long enough to need finding things in it.

   ARIA: the trigger is a button that opens a listbox; focus moves
   to the search input, which is the combobox (aria-activedescendant
   points at the highlighted option). The list sits in the top
   layer as a popover, so a dialog's scrolling body never clips it.
   ============================================================ */

export interface ComboboxOption {
  value: string;
  label: string;
  /** Extra words the search also matches, e.g. the label in the other language. */
  keywords?: string[];
}

export interface ComboboxFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: ComboboxOption[];
  /** Placeholder of the search row, e.g. "Ara…". */
  searchPlaceholder: string;
  /** Accessible name of the button that clears the search. */
  clearLabel: string;
  /** Shown in the list when the search matches nothing. */
  emptyText: string;
  hint?: string;
  error?: string;
  hideLabel?: boolean;
  required?: boolean;
  disabled?: boolean;
  id?: string;
  fieldClassName?: string;
}

/** Lower case, Turkish-aware, without accents: "İnşaat", "insaat" and "INSAAT" all match. */
export function foldForSearch(text: string): string {
  return text
    .toLocaleLowerCase("tr")
    .replace(/ı/g, "i")
    .normalize("NFD")
    .replace(/\p{M}/gu, "");
}

/** Options whose label or keywords contain every word of the query, in their original order. */
export function filterOptions(options: ComboboxOption[], query: string): ComboboxOption[] {
  const words = foldForSearch(query).split(/\s+/).filter(Boolean);
  if (words.length === 0) return options;
  return options.filter((option) => {
    const haystack = foldForSearch([option.label, ...(option.keywords ?? [])].join(" "));
    return words.every((word) => haystack.includes(word));
  });
}

const GAP = 4;
const MAX_LIST_HEIGHT = 320;
const MIN_WIDTH = 240;

export function ComboboxField({
  label,
  value,
  onChange,
  options,
  searchPlaceholder,
  clearLabel,
  emptyText,
  hint,
  error,
  hideLabel,
  required,
  disabled,
  id,
  fieldClassName,
}: ComboboxFieldProps) {
  const generated = useId();
  const fieldId = id ?? generated;
  const listId = `${fieldId}-list`;
  const valueId = `${fieldId}-value`;
  const optionId = (index: number): string => `${fieldId}-option-${index}`;

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const [position, setPosition] = useState<CSSProperties>({});

  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  const selected = options.find((option) => option.value === value);
  const visible = useMemo(() => filterOptions(options, query), [options, query]);

  /** Under the trigger, or above it when there is more room there; as wide as the trigger. */
  const place = useCallback((): void => {
    const trigger = triggerRef.current;
    if (!trigger) return;
    const rect = trigger.getBoundingClientRect();
    const below = window.innerHeight - rect.bottom - GAP * 2;
    const above = rect.top - GAP * 2;
    const up = below < Math.min(MAX_LIST_HEIGHT, 200) && above > below;
    const width = Math.max(rect.width, MIN_WIDTH);
    // wider than the trigger and no room on the right: line up with its right edge instead
    const left = rect.left + width > window.innerWidth - 8 ? rect.right - width : rect.left;
    setPosition({
      left: Math.max(8, left),
      width,
      maxHeight: Math.min(MAX_LIST_HEIGHT + 60, up ? above : below),
      ...(up ? { bottom: window.innerHeight - rect.top + GAP } : { top: rect.bottom + GAP }),
    });
  }, []);

  const openList = (seed = ""): void => {
    if (disabled) return;
    setQuery(seed);
    const all = filterOptions(options, seed);
    const current = all.findIndex((option) => option.value === value);
    setActive(Math.max(0, current));
    place();
    setOpen(true);
  };

  const close = (returnFocus: boolean): void => {
    setOpen(false);
    if (returnFocus) triggerRef.current?.focus();
  };

  const choose = (option: ComboboxOption): void => {
    if (option.value !== value) onChange(option.value);
    close(true);
  };

  // show the popover in the top layer and hand focus to the search row
  useLayoutEffect(() => {
    const popover = popoverRef.current;
    if (!open || !popover) return;
    if (typeof popover.showPopover === "function" && !popover.matches(":popover-open")) popover.showPopover();
    inputRef.current?.focus({ preventScroll: true });
    // the input took the caret before the seed letter landed: put it at the end
    const input = inputRef.current;
    if (input) input.setSelectionRange(input.value.length, input.value.length);
  }, [open]);

  // keep it under the trigger while the page or a dialog scrolls; close on a click outside
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent): void => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [open, place]);

  // the highlighted option stays in view as the arrows move it
  useEffect(() => {
    if (!open) return;
    listRef.current?.children[active]?.scrollIntoView({ block: "nearest" });
  }, [active, open]);

  const onTriggerKeyDown = (event: KeyboardEvent<HTMLButtonElement>): void => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp" || event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      openList();
      return;
    }
    // typing on the closed field starts a search with that letter
    if (event.key.length === 1 && !event.metaKey && !event.ctrlKey && !event.altKey) {
      event.preventDefault();
      openList(event.key);
    }
  };

  const onInputKeyDown = (event: KeyboardEvent<HTMLInputElement>): void => {
    const last = visible.length - 1;
    const move = (index: number): void => {
      event.preventDefault();
      setActive(Math.max(0, Math.min(last, index)));
    };
    switch (event.key) {
      case "ArrowDown":
        return move(active >= last ? 0 : active + 1);
      case "ArrowUp":
        return move(active <= 0 ? last : active - 1);
      case "PageDown":
        return move(active + 8);
      case "PageUp":
        return move(active - 8);
      case "Enter": {
        event.preventDefault();
        const option = visible[active];
        if (option) choose(option);
        return;
      }
      case "Escape":
        // close the list only, not the dialog around it
        event.preventDefault();
        event.stopPropagation();
        if (query) setQuery("");
        else close(true);
        return;
      case "Tab":
        // focus goes back to the trigger first, so Tab moves on from there
        close(true);
        return;
    }
  };

  const onQueryChange = (next: string): void => {
    setQuery(next);
    setActive(0);
  };

  return (
    <FieldChrome id={fieldId} label={label} required={required} hint={hint} error={error} hideLabel={hideLabel} className={fieldClassName}>
      <div ref={rootRef} className="relative">
        <button
          ref={triggerRef}
          id={fieldId}
          type="button"
          disabled={disabled}
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-controls={open ? listId : undefined}
          aria-labelledby={`${fieldId}-label ${valueId}`}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy(fieldId, hint, error)}
          onClick={() => (open ? close(false) : openList())}
          onKeyDown={onTriggerKeyDown}
          className="field-shell flex h-10 items-center gap-2 pr-2.5 pl-3 text-left text-paragraph-sm outline-none"
        >
          <span id={valueId} className={cx("min-w-0 flex-1 truncate", !selected && "text-text-soft-400")}>
            {selected?.label ?? ""}
          </span>
          <Icon icon={faChevronDown} className={cx("text-icon-sub-600 transition-transform duration-150", open && "rotate-180")} />
        </button>

        {open ? (
          <div
            ref={popoverRef}
            popover="manual"
            style={position}
            className="fixed inset-auto z-50 m-0 flex flex-col overflow-hidden rounded-16 border border-stroke-soft-200 bg-bg-white-0 p-0 text-text-strong-950 shadow-regular-md animate-[panel-fade-in_150ms_ease-out]"
          >
            {/* Apex "Dropdown Misc Items / Search" */}
            <div className="flex shrink-0 items-center gap-2 border-b border-stroke-soft-200 p-2 pl-4">
              <Icon icon={faMagnifyingGlass} className={query ? "text-icon-strong-950" : "text-icon-soft-400"} />
              <input
                ref={inputRef}
                type="text"
                role="combobox"
                aria-label={label}
                aria-expanded
                aria-controls={listId}
                aria-autocomplete="list"
                aria-activedescendant={visible[active] ? optionId(active) : undefined}
                autoComplete="off"
                spellCheck={false}
                placeholder={searchPlaceholder}
                value={query}
                onChange={(event) => onQueryChange(event.target.value)}
                onKeyDown={onInputKeyDown}
                className="h-5 min-w-0 flex-1 bg-transparent text-paragraph-sm text-text-strong-950 outline-none placeholder:text-text-soft-400 focus-visible:shadow-none"
              />
              {query ? (
                <button
                  type="button"
                  tabIndex={-1}
                  aria-label={clearLabel}
                  title={clearLabel}
                  onClick={() => {
                    onQueryChange("");
                    inputRef.current?.focus();
                  }}
                  className="-my-1 grid size-7 place-items-center rounded-6 text-icon-soft-400 transition-ui hover:bg-bg-weak-50 hover:text-icon-strong-950"
                >
                  <Icon icon={faXmark} />
                </button>
              ) : null}
            </div>

            {/* Apex "Dropdown" list: 8px padding, 4px gap, 36px items */}
            <ul ref={listRef} id={listId} role="listbox" aria-label={label} className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto overscroll-contain p-2">
              {visible.map((option, index) => {
                const isSelected = option.value === value;
                return (
                  <li
                    key={option.value}
                    id={optionId(index)}
                    role="option"
                    aria-selected={isSelected}
                    onPointerMove={() => setActive(index)}
                    onPointerDown={(event) => event.preventDefault() /* keep focus in the search row */}
                    onClick={() => choose(option)}
                    className={cx(
                      "flex h-9 shrink-0 cursor-pointer items-center gap-2 rounded-8 px-2 text-paragraph-sm text-text-strong-950",
                      index === active ? "bg-bg-weak-50" : "bg-bg-white-0",
                    )}
                  >
                    <span className="min-w-0 flex-1 truncate">{option.label}</span>
                    {isSelected ? <Icon icon={faCheck} className="text-icon-sub-600" /> : null}
                  </li>
                );
              })}
              {visible.length === 0 ? (
                <li role="presentation" className="px-2 py-2 text-paragraph-sm text-text-soft-400">
                  {emptyText}
                </li>
              ) : null}
            </ul>
          </div>
        ) : null}
      </div>
    </FieldChrome>
  );
}
