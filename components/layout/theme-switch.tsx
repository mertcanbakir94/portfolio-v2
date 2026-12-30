"use client";

import { useSyncExternalStore } from "react";
import type { Locale } from "@/lib/i18n/config";
import { chooseTheme, currentTheme, subscribeToTheme, type Theme } from "@/lib/theme";
import { useSiteDict } from "@/components/providers/site-content";
import { IconMoon, IconSun } from "@/components/ui/icons";

/** The theme on the page. The server cannot know it: it says light until hydration, so nothing visible may depend on it before then. */
function useTheme(): Theme {
  return useSyncExternalStore<Theme>(subscribeToTheme, currentTheme, () => "light");
}

interface ThemeToggleProps {
  locale: Locale;
  /** same meaning as on the language switch beside it: "dark" on the dark glass */
  tone?: "light" | "dark";
  /** its size, and where it shows */
  className: string;
}

/** Round button, in the bar on desktop and beside the main button of the menu on phones: shows the theme a click leads to. */
export function ThemeToggle({ locale, tone = "light", className }: ThemeToggleProps) {
  const theme = useTheme();
  const t = useSiteDict(locale).header;
  return (
    <button
      type="button"
      aria-label={t.darkTheme}
      aria-pressed={theme === "dark"}
      onClick={() => chooseTheme(currentTheme() === "dark" ? "light" : "dark")}
      className={`shrink-0 place-items-center rounded-full transition-[background-color,transform] duration-300 active:scale-90 ${
        tone === "dark" ? "bg-white/10 hover:bg-white/20" : "bg-paper-3 hover:bg-fg/20"
      } ${className}`}
    >
      {/* chosen in CSS, so the right icon is there from the first paint */}
      <IconMoon className="h-5 w-5 dark:hidden" />
      <IconSun className="hidden h-5 w-5 dark:block" />
    </button>
  );
}
