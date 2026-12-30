"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, useTransition, type ReactNode } from "react";
import {
  faArrowRightFromBracket,
  faArrowUpRightFromSquare,
  faBars,
  faBriefcase,
  faCamera,
  faChevronRight,
  faEarthEurope,
  faEllipsisVertical,
  faFolderOpen,
  faGear,
  faHouse,
  faImages,
  faLanguage,
  faLayerGroup,
  faMoon,
  faSun,
  faXmark,
} from "@fortawesome/free-solid-svg-icons";
import { setPanelLangAction, setPanelThemeAction, signOutAction } from "@/app/panel/(app)/actions";
import { cx } from "@/components/panel/ui/cx";
import { Segmented } from "@/components/panel/ui/display";
import { Icon, type IconDefinition } from "@/components/panel/ui/icon";
import { Menu } from "@/components/panel/ui/overlay";
import { PANEL_LANGS, type PanelLang } from "@/lib/cms/i18n";
import type { CommonStrings } from "@/lib/cms/i18n/common";
import type { PublishState } from "@/lib/cms/services/publish";
import { CommandMenu } from "./command-menu";
import type { SearchEntry } from "./command-model";
import { PanelLink, usePanel } from "./panel-context";
import { PublishCard } from "./publish-panel";
import { useSaveShortcut } from "./save-shortcut";

export type { SearchEntry } from "./command-model";

export interface ShellProps {
  /** Number shown next to "Projeler": published projects. */
  projectCount: number;
  siteUrl: string;
  user: { name: string; email: string };
  searchIndex: SearchEntry[];
  /** Saved changes waiting to go live; the sidebar shows them with the publish button. */
  publish?: PublishState;
  children: ReactNode;
}

type NavKey = "overview" | "projects" | "home" | "experience" | "photos" | "media" | "translations" | "settings";

interface NavItem {
  key: NavKey;
  path: string;
  icon: IconDefinition;
}

const NAV: { group: keyof CommonStrings["nav"]["groups"]; items: NavItem[] }[] = [
  {
    group: "content",
    items: [
      { key: "overview", path: "/", icon: faHouse },
      { key: "projects", path: "/projects", icon: faFolderOpen },
      { key: "home", path: "/home", icon: faLayerGroup },
      { key: "experience", path: "/experience", icon: faBriefcase },
      { key: "photos", path: "/photos", icon: faCamera },
    ],
  },
  {
    group: "resources",
    items: [
      { key: "media", path: "/media", icon: faImages },
      { key: "translations", path: "/translations", icon: faLanguage },
    ],
  },
  { group: "site", items: [{ key: "settings", path: "/settings", icon: faGear }] },
];

/** The brand tile: "M" with the Ember dot. */
export function Mark() {
  return (
    <span className="relative grid size-10 shrink-0 place-items-center rounded-10 bg-static-black text-label-lg text-static-white" aria-hidden>
      M<span className="absolute right-2 bottom-2.5 size-1.5 rounded-full bg-primary-base" />
    </span>
  );
}

function initials(name: string): string {
  const words = name.trim().split(/\s+/);
  return `${words[0]?.[0] ?? ""}${words[words.length - 1]?.[0] ?? ""}`.toLocaleUpperCase("tr");
}

function hostOf(url: string): string {
  try {
    return new URL(url).host;
  } catch {
    return url;
  }
}

export function PanelShell({ projectCount, siteUrl, user, searchIndex, publish, children }: ShellProps) {
  const { t, lang, theme, href } = usePanel();
  const pathname = usePathname();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  useSaveShortcut();
  const [, startTransition] = useTransition();

  useEffect(() => setMenuOpen(false), [pathname]);

  const isActive = (path: string): boolean => {
    const target = href(path);
    return path === "/" ? pathname === target : pathname === target || pathname.startsWith(`${target}/`);
  };

  const setLang = (next: PanelLang): void => {
    startTransition(async () => {
      await setPanelLangAction(next);
      router.refresh();
    });
  };

  const toggleTheme = (): void => {
    startTransition(async () => {
      await setPanelThemeAction(theme === "dark" ? "light" : "dark");
      router.refresh();
    });
  };

  return (
    <div className="min-h-dvh lg:pl-68">
      <a href="#panel-main" className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-8 focus:bg-bg-white-0 focus:px-3 focus:py-2 focus:text-label-sm">
        {t.nav.skipToContent}
      </a>

      {menuOpen ? <button type="button" aria-label={t.nav.closeMenu} onClick={() => setMenuOpen(false)} className="fixed inset-0 z-30 bg-overlay lg:hidden" /> : null}

      <aside
        className={cx(
          "fixed inset-y-0 left-0 z-40 flex w-68 flex-col border-r border-stroke-soft-200 bg-bg-white-0 transition-transform duration-200 ease-out lg:translate-x-0",
          menuOpen ? "translate-x-0" : "-translate-x-full max-lg:invisible",
        )}
      >
        <div className="flex flex-col gap-3 border-b border-stroke-soft-200 p-4">
          <div className="flex items-center gap-3">
            <Mark />
            <div className="min-w-0 flex-1">
              <p className="truncate text-label-sm text-text-strong-950">{t.product.name}</p>
              <p className="truncate text-paragraph-xs text-text-sub-600">{t.product.sub}</p>
            </div>
            <button type="button" aria-label={t.nav.closeMenu} onClick={() => setMenuOpen(false)} className="grid size-8 place-items-center rounded-8 text-icon-sub-600 hover:bg-bg-weak-50 lg:hidden">
              <Icon icon={faXmark} />
            </button>
          </div>
          <CommandMenu index={searchIndex} />
        </div>

        <nav aria-label={t.nav.main} className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-2">
          {NAV.map((section) => (
            <div key={section.group} className="py-2">
              <p className="px-2 pt-2 pb-2 text-subheading-xs text-text-soft-400 uppercase">{t.nav.groups[section.group]}</p>
              <ul className="flex flex-col gap-1">
                {section.items.map((item) => {
                  const active = isActive(item.path);
                  return (
                    <li key={item.key}>
                      <PanelLink
                        href={item.path}
                        aria-current={active ? "page" : undefined}
                        className={cx(
                          "relative flex h-9 items-center gap-2 rounded-8 px-2 text-label-sm transition-ui",
                          active ? "bg-bg-weak-50 text-text-strong-950" : "text-text-sub-600 hover:bg-bg-weak-50 hover:text-text-strong-950",
                        )}
                      >
                        {/* Selected item: a bar flush with the sidebar's left edge (the nav's 16px padding). */}
                        {active ? <span aria-hidden className="absolute top-1/2 -left-4 h-5 w-1 -translate-y-1/2 rounded-r-4 bg-primary-base" /> : null}
                        <Icon icon={item.icon} className={active ? "text-primary-base" : "text-icon-sub-600"} />
                        <span className="flex-1">{t.nav[item.key]}</span>
                        {item.key === "projects" ? (
                          <span className="rounded-full bg-bg-weak-50 px-1.5 text-label-xs text-text-sub-600 tabular-nums ring-1 ring-stroke-soft-200">{projectCount}</span>
                        ) : null}
                        {active ? <Icon icon={faChevronRight} size={16} className="text-icon-sub-600" /> : null}
                      </PanelLink>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>

        <div className="flex flex-col gap-3 border-t border-stroke-soft-200 p-4">
          <a
            href={siteUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="group flex h-9 items-center gap-2 rounded-8 px-2 text-label-sm text-text-sub-600 transition-ui hover:bg-bg-weak-50 hover:text-text-strong-950"
          >
            <Icon icon={faEarthEurope} className="text-icon-sub-600" />
            <span className="flex-1 truncate">{hostOf(siteUrl)}</span>
            <Icon icon={faArrowUpRightFromSquare} size={16} className="text-icon-soft-400 transition-ui group-hover:text-icon-sub-600" />
            <span className="sr-only">{t.chrome.opensInNewTab}</span>
          </a>
          {publish ? <PublishCard state={publish} /> : null}
          <div className="flex items-center gap-2 px-2">
            <Icon icon={faLanguage} className="text-icon-sub-600" />
            <span className="flex-1 text-label-sm text-text-sub-600">{t.chrome.panelLanguage}</span>
            <Segmented
              size="sm"
              label={t.chrome.panelLanguage}
              value={lang}
              onChange={setLang}
              options={PANEL_LANGS.map((value) => ({ value, label: value.toUpperCase() }))}
            />
          </div>
          <div className="flex items-center gap-3 rounded-12 border border-stroke-soft-200 p-2.5 shadow-regular-xs">
            <span className="relative grid size-10 shrink-0 place-items-center rounded-full bg-primary-alpha-24 text-label-md text-text-strong-950" aria-hidden>
              {initials(user.name)}
              <span className="absolute right-0 bottom-0 size-2.5 rounded-full bg-success-base ring-2 ring-bg-white-0" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-label-sm text-text-strong-950">
                {user.name} <span className="sr-only">· {t.chrome.role}</span>
              </p>
              <p className="truncate text-paragraph-xs text-text-sub-600">{user.email}</p>
            </div>
            <Menu
              label={t.chrome.userMenu}
              icon={faEllipsisVertical}
              placement="top"
              items={[
                { id: "theme", label: theme === "dark" ? t.chrome.lightTheme : t.chrome.darkTheme, icon: theme === "dark" ? faSun : faMoon, onSelect: toggleTheme },
                { id: "signout", label: t.chrome.signOut, icon: faArrowRightFromBracket, onSelect: () => startTransition(() => signOutAction()) },
              ]}
            />
          </div>
        </div>
      </aside>

      <div className="min-w-0">
        <div className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b border-stroke-soft-200 bg-bg-white-0 px-4 lg:hidden">
          <button type="button" aria-label={t.nav.openMenu} aria-expanded={menuOpen} onClick={() => setMenuOpen(true)} className="grid size-9 place-items-center rounded-8 text-icon-sub-600 hover:bg-bg-weak-50">
            <Icon icon={faBars} />
          </button>
          <p className="truncate text-label-sm text-text-strong-950">{t.product.name}</p>
        </div>
        <main id="panel-main" tabIndex={-1} className="outline-none focus-visible:shadow-none">
          {children}
        </main>
      </div>
    </div>
  );
}
