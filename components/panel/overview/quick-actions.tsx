"use client";

import { faBolt, faGear, faPen, faPlus, faUpload, faXmark } from "@fortawesome/free-solid-svg-icons";
import { PanelLink, usePanel } from "@/components/panel/shell/panel-context";
import { buttonClass } from "@/components/panel/ui/button";
import { cx } from "@/components/panel/ui/cx";
import { Icon, type IconDefinition } from "@/components/panel/ui/icon";
import { useMenu } from "@/components/panel/ui/overlay";
import { OVERVIEW } from "@/lib/cms/i18n/screens";

type QuickId = Exclude<keyof (typeof OVERVIEW)["tr"]["quick"], "title">;

/** From top to bottom. `place` follows the arc from above the button to its left; `--spread-*` points back at it. */
const ACTIONS: { id: QuickId; icon: IconDefinition; href: string; place: string }[] = [
  { id: "addProject", icon: faPlus, href: "/projects?new=1", place: "right-0 bottom-42 [--spread-y:3rem]" },
  { id: "editHome", icon: faPen, href: "/home", place: "right-9 bottom-29 [--spread-x:1.5rem] [--spread-y:2.5rem]" },
  { id: "openSeo", icon: faGear, href: "/settings?tab=seo", place: "right-15 bottom-16 [--spread-x:2.5rem] [--spread-y:1.5rem]" },
  { id: "upload", icon: faUpload, href: "/media", place: "right-18 bottom-2 [--spread-x:3rem]" },
];
const STAGGER_MS = 30;

/** A round button that floats in the corner of the window. The common tasks open in an arc around it. */
export function QuickActions() {
  const { lang } = usePanel();
  const s = OVERVIEW[lang].quick;
  const { open, setOpen, close, rootRef, triggerRef, listRef, menuId, onKeyDown } = useMenu();

  return (
    <div ref={rootRef} className="fixed right-4 bottom-4 z-20 one-screen-tall:right-8 one-screen-tall:bottom-8">
      {open ? <div aria-hidden onClick={() => close(false)} className="fixed inset-0 animate-[panel-fade-in_200ms_ease-out] bg-overlay lg:left-68" /> : null}
      <button
        ref={triggerRef}
        type="button"
        aria-label={s.title}
        title={s.title}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={() => setOpen((current) => !current)}
        className="relative grid size-14 place-items-center rounded-full bg-bg-strong-950 text-text-white-0 shadow-floating transition-ui hover:bg-bg-surface-800"
      >
        <Icon icon={open ? faXmark : faBolt} size={20} />
      </button>
      {open ? (
        <div ref={listRef} id={menuId} role="menu" aria-label={s.title} onKeyDown={onKeyDown}>
          {ACTIONS.map((action, index) => (
            <PanelLink
              key={action.id}
              href={action.href}
              role="menuitem"
              onClick={() => close(false)}
              className={cx(buttonClass("stroke"), "absolute animate-[panel-spread-in_320ms_var(--ease-out)_backwards]", action.place)}
              style={{ animationDelay: `${(ACTIONS.length - 1 - index) * STAGGER_MS}ms` }}
            >
              <Icon icon={action.icon} />
              {s[action.id]}
            </PanelLink>
          ))}
        </div>
      ) : null}
    </div>
  );
}
