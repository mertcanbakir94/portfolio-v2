"use client";

import { useId, useState, useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";
import { motion } from "motion/react";
import { useReducedMotion } from "@/lib/use-reduced-motion";
import { LOCALES, LOCALE_COOKIE, LOCALE_NAME, stripLocale, type Locale } from "@/lib/i18n/config";
import { useSiteDict } from "@/components/providers/site-content";

const KNOB_SPRING = { type: "spring" as const, stiffness: 520, damping: 34 };
const SWITCH_DELAY_MS = 160;
const ONE_YEAR = 60 * 60 * 24 * 365;

interface LangSwitchProps {
  locale: Locale;
  tone?: "light" | "dark";
}

/** EN/TR segmented switch with a sliding knob. Keeps path, query, hash and scroll. */
export function LangSwitch({ locale, tone = "light" }: LangSwitchProps) {
  const router = useRouter();
  const pathname = usePathname();
  const rm = useReducedMotion();
  const knobId = useId();
  const [selected, setSelected] = useState<Locale>(locale);
  const [pending, startTransition] = useTransition();
  const label = useSiteDict(locale).header.language;

  const go = (next: Locale) => {
    if (next === selected) return;
    setSelected(next); // let the knob slide first
    document.cookie = `${LOCALE_COOKIE}=${next}; path=/; max-age=${ONE_YEAR}; samesite=lax`;
    const target = `/${next}${stripLocale(pathname ?? "")}${window.location.search}${window.location.hash}`;
    window.setTimeout(() => startTransition(() => router.replace(target, { scroll: false })), rm ? 0 : SWITCH_DELAY_MS);
  };

  const dark = tone === "dark";
  return (
    <div
      role="group"
      aria-label={label}
      aria-busy={pending}
      className={`relative inline-flex rounded-full p-0.5 text-xs font-semibold ${dark ? "bg-white/10" : "bg-paper-3"}`}
    >
      {LOCALES.map((l) => {
        const on = l === selected;
        return (
          <button
            key={l}
            type="button"
            lang={l}
            aria-pressed={on}
            // the visible code comes first, so voice control ("click EN") matches the accessible name
            aria-label={`${l.toUpperCase()}, ${LOCALE_NAME[l]}`}
            onClick={() => go(l)}
            // a full circle; the invisible box around it keeps the touch area taller than the pill
            className="relative grid h-9 w-9 place-items-center rounded-full uppercase before:absolute before:-inset-y-1 before:inset-x-0 transition-transform active:scale-90"
          >
            {on && (
              <motion.span
                layoutId={knobId}
                transition={rm ? { duration: 0 } : KNOB_SPRING}
                className={`absolute inset-0 rounded-full ${dark ? "bg-white" : "bg-solid"}`}
              />
            )}
            <span className={`relative transition-colors duration-200 ${on ? (dark ? "text-ink" : "text-on-solid") : dark ? "text-white/70" : "text-fg/60"}`}>
              {l}
            </span>
          </button>
        );
      })}
    </div>
  );
}
