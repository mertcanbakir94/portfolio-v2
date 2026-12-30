"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { faEllipsis, faXmark } from "@fortawesome/free-solid-svg-icons";
import { Button, IconButton, buttonClass, type ButtonSize, type ButtonVariant } from "./button";
import { cx } from "./cx";
import { Icon, type IconDefinition } from "./icon";

/* ---------- dialog ---------- */

export interface DialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  /** Accessible name of the close button. */
  closeLabel: string;
  /** Buttons at the bottom right. */
  footer?: ReactNode;
  size?: "sm" | "md" | "lg" | "xl";
  children?: ReactNode;
}

const DIALOG_WIDTH: Record<NonNullable<DialogProps["size"]>, string> = { sm: "max-w-100", md: "max-w-130", lg: "max-w-180", xl: "max-w-240" };

/**
 * A modal on the native <dialog>: the browser traps focus, closes on Escape and
 * returns focus to the control that opened it.
 */
export function Dialog({ open, onClose, title, description, closeLabel, footer, size = "md", children }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.dataset.openedAt = String(performance.now()); // lets tooltips skip the focus the browser places on open
      dialog.showModal();
    }
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      aria-describedby={description ? descriptionId : undefined}
      onClose={onClose}
      onCancel={onClose}
      onClick={(event) => {
        if (event.target === ref.current) onClose(); // click on the backdrop
      }}
      className={cx(
        "m-auto w-[calc(100vw-2rem)] rounded-20 border border-stroke-soft-200 bg-bg-white-0 p-0 text-text-strong-950 shadow-regular-md open:animate-[panel-fade-in_200ms_ease-out]",
        DIALOG_WIDTH[size],
      )}
    >
      {open ? (
        <div className="flex max-h-[calc(100dvh-4rem)] flex-col">
          <header className="flex items-start gap-3 border-b border-stroke-soft-200 px-5 py-4">
            <div className="min-w-0 flex-1">
              <h2 id={titleId} className="text-label-md">
                {title}
              </h2>
              {description ? (
                <p id={descriptionId} className="mt-1 text-paragraph-sm text-text-sub-600">
                  {description}
                </p>
              ) : null}
            </div>
            <IconButton icon={faXmark} label={closeLabel} size="xs" onClick={onClose} />
          </header>
          {children ? <div className="overflow-y-auto px-5 py-4">{children}</div> : null}
          {footer ? <footer className="flex flex-wrap justify-end gap-2 border-t border-stroke-soft-200 px-5 py-4">{footer}</footer> : null}
        </div>
      ) : null}
    </dialog>
  );
}

export interface ConfirmDialogProps {
  open: boolean;
  title: string;
  text: string;
  confirmLabel: string;
  cancelLabel: string;
  closeLabel: string;
  /** "danger" for deletions (the default), "primary" for harmless confirmations. */
  tone?: "danger" | "primary";
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({ open, title, text, confirmLabel, cancelLabel, closeLabel, tone = "danger", loading, onConfirm, onCancel }: ConfirmDialogProps) {
  return (
    <Dialog
      open={open}
      onClose={onCancel}
      title={title}
      description={text}
      closeLabel={closeLabel}
      size="sm"
      footer={
        <>
          <Button variant="stroke" size="sm" onClick={onCancel}>
            {cancelLabel}
          </Button>
          <Button variant={tone === "danger" ? "danger" : "primary"} size="sm" loading={loading} onClick={onConfirm}>
            {confirmLabel}
          </Button>
        </>
      }
    />
  );
}

/* ---------- menu ---------- */

export interface MenuItem {
  id: string;
  label: string;
  icon?: IconDefinition;
  tone?: "default" | "danger";
  disabled?: boolean;
  onSelect: () => void;
}

export interface MenuProps {
  /** Accessible name of the trigger button. */
  label: string;
  items: MenuItem[];
  icon?: IconDefinition;
  /** Visible text on the trigger; without it the trigger is an icon button. */
  text?: string;
  /** Icon after the text, e.g. a chevron on a labelled trigger. */
  iconRight?: IconDefinition;
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Side of the trigger the list lines up with. */
  align?: "start" | "end";
  /** Open above the trigger (for menus at the bottom of the screen). */
  placement?: "bottom" | "top";
  className?: string;
}

/** Open state, focus and keys of a menu button: arrow keys move, Enter selects, Escape closes. */
export function useMenu() {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const menuId = useId();

  useEffect(() => {
    if (!open) return;
    listRef.current?.querySelector<HTMLElement>("[role=menuitem]:not([disabled])")?.focus();
    const onPointerDown = (event: PointerEvent): void => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open]);

  const close = (returnFocus: boolean): void => {
    setOpen(false);
    if (returnFocus) triggerRef.current?.focus();
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>): void => {
    if (event.key === "Escape") {
      event.stopPropagation();
      close(true);
      return;
    }
    if (event.key === "Tab") {
      setOpen(false);
      return;
    }
    const enabled = Array.from(listRef.current?.querySelectorAll<HTMLElement>("[role=menuitem]:not([disabled])") ?? []);
    const index = enabled.indexOf(document.activeElement as HTMLElement);
    const target =
      event.key === "ArrowDown" ? enabled[(index + 1) % enabled.length] : event.key === "ArrowUp" ? enabled[(index - 1 + enabled.length) % enabled.length] : event.key === "Home" ? enabled[0] : event.key === "End" ? enabled[enabled.length - 1] : null;
    if (target) {
      event.preventDefault();
      target.focus();
    }
  };

  return { open, setOpen, close, rootRef, triggerRef, listRef, menuId, onKeyDown };
}

/** A button that opens a short list of actions. Arrow keys move, Enter selects, Escape closes. */
export function Menu({ label, items, icon = faEllipsis, text, iconRight, variant = "ghost", size = "sm", align = "end", placement = "bottom", className }: MenuProps) {
  const { open, setOpen, close, rootRef, triggerRef, listRef, menuId, onKeyDown } = useMenu();

  return (
    <div ref={rootRef} className={cx("relative inline-flex", className)}>
      <button
        ref={triggerRef}
        type="button"
        aria-label={text ? undefined : label}
        title={text ? undefined : label}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={() => setOpen((current) => !current)}
        className={buttonClass(variant, size, !text)}
      >
        <Icon icon={icon} />
        {text}
        {iconRight ? <Icon icon={iconRight} /> : null}
      </button>
      {open ? (
        <div
          ref={listRef}
          id={menuId}
          role="menu"
          aria-label={label}
          onKeyDown={onKeyDown}
          className={cx(
            "absolute z-30 min-w-48 rounded-12 border border-stroke-soft-200 bg-bg-white-0 p-1.5 shadow-regular-md animate-[panel-fade-in_150ms_ease-out]",
            align === "end" ? "right-0" : "left-0",
            placement === "bottom" ? "top-full mt-1" : "bottom-full mb-1",
          )}
        >
          {items.map((item) => (
            <button
              key={item.id}
              type="button"
              role="menuitem"
              disabled={item.disabled}
              onClick={() => {
                close(true);
                item.onSelect();
              }}
              className={cx(
                "flex h-9 w-full items-center gap-2 rounded-8 px-2 text-left text-paragraph-sm transition-ui disabled:text-text-disabled-300",
                item.tone === "danger" ? "text-error-text hover:bg-error-lighter" : "text-text-strong-950 hover:bg-bg-weak-50",
              )}
            >
              {item.icon ? <Icon icon={item.icon} className={item.tone === "danger" ? undefined : "text-icon-sub-600"} /> : null}
              <span className="flex-1 whitespace-nowrap">{item.label}</span>
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
