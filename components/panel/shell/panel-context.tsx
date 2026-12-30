"use client";

import Link from "next/link";
import { createContext, useContext, useMemo, type ComponentProps, type ReactNode } from "react";
import { COMMON, type CommonStrings } from "@/lib/cms/i18n/common";
import type { PanelLang, PanelTheme } from "@/lib/cms/i18n";
import { joinPanelPath } from "@/lib/cms/routing";

interface PanelContextValue {
  /** Language of the panel chrome. */
  lang: PanelLang;
  theme: PanelTheme;
  /** Shared strings in the panel language. */
  t: CommonStrings;
  /** Turn a panel-relative path ("/projects") into a URL for this host. */
  href: (path: string) => string;
}

const PanelContext = createContext<PanelContextValue | null>(null);

interface PanelProviderProps {
  lang: PanelLang;
  theme: PanelTheme;
  /** "" on the panel host, "/panel" elsewhere. */
  base: string;
  children: ReactNode;
}

export function PanelProvider({ lang, theme, base, children }: PanelProviderProps) {
  const value = useMemo<PanelContextValue>(
    () => ({ lang, theme, t: COMMON[lang], href: (path) => joinPanelPath(base, path) }),
    [lang, theme, base],
  );
  return <PanelContext.Provider value={value}>{children}</PanelContext.Provider>;
}

export function usePanel(): PanelContextValue {
  const value = useContext(PanelContext);
  if (!value) throw new Error("usePanel must be used inside PanelProvider");
  return value;
}

type PanelLinkProps = Omit<ComponentProps<typeof Link>, "href"> & {
  /** Panel-relative path, e.g. "/projects/tovivu". */
  href: string;
};

/** A link to another panel page; adds the panel's URL prefix for the current host. */
export function PanelLink({ href, ...props }: PanelLinkProps) {
  const panel = usePanel();
  return <Link href={panel.href(href)} {...props} />;
}
