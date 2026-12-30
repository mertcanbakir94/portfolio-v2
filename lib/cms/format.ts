/* ============================================================
   Dates and sizes as the panel shows them. All times are shown
   in the site's time zone (Europe/Istanbul).
   ============================================================ */
import type { PanelLang } from "@/lib/cms/i18n";

const TIME_ZONE = "Europe/Istanbul";
// en-US for month names: "Sep", as the site writes it (en-GB gives "Sept"). Day order is set by hand below.
const LOCALE: Record<PanelLang, string> = { tr: "tr-TR", en: "en-US" };
const RELATIVE: Record<PanelLang, { today: string; yesterday: string }> = {
  tr: { today: "Bugün", yesterday: "Dün" },
  en: { today: "Today", yesterday: "Yesterday" },
};
const BYTES_PER_KB = 1024;

function parts(date: Date, lang: PanelLang, options: Intl.DateTimeFormatOptions): Record<string, string> {
  const formatted = new Intl.DateTimeFormat(LOCALE[lang], { timeZone: TIME_ZONE, ...options }).formatToParts(date);
  return Object.fromEntries(formatted.map((part) => [part.type, part.value]));
}

/** "22 Kas 2026" / "22 Nov 2026" */
export function formatDay(iso: string, lang: PanelLang): string {
  const p = parts(new Date(iso), lang, { day: "numeric", month: "short", year: "numeric" });
  return `${p.day} ${p.month} ${p.year}`;
}

/** "14.32" in Turkish, "14:32" in English. */
export function formatTime(iso: string, lang: PanelLang): string {
  const p = parts(new Date(iso), lang, { hour: "2-digit", minute: "2-digit", hour12: false });
  return `${p.hour}${lang === "tr" ? "." : ":"}${p.minute}`;
}

/** "20 Kas 2026, 14.32" */
export function formatDateTime(iso: string, lang: PanelLang): string {
  return `${formatDay(iso, lang)}, ${formatTime(iso, lang)}`;
}

/** Calendar day in the site's time zone, as "YYYY-MM-DD". */
function dayKey(date: Date): string {
  const p = parts(date, "en", { year: "numeric", month: "2-digit", day: "2-digit" });
  return `${p.year}-${p.month}-${p.day}`;
}

const DAY_MS = 24 * 60 * 60 * 1000;

/** "Bugün, 11.20", "Dün, 17.05", otherwise the day. */
export function formatRelative(iso: string, lang: PanelLang, now: Date = new Date()): string {
  const date = new Date(iso);
  const key = dayKey(date);
  if (key === dayKey(now)) return `${RELATIVE[lang].today}, ${formatTime(iso, lang)}`;
  if (key === dayKey(new Date(now.getTime() - DAY_MS))) return `${RELATIVE[lang].yesterday}, ${formatTime(iso, lang)}`;
  return formatDay(iso, lang);
}

/** "2025-09" → "Eyl 2025" / "Sep 2025" */
export function formatYearMonth(value: string, lang: PanelLang): string {
  const [year, month] = value.split("-").map(Number);
  const p = parts(new Date(Date.UTC(year, month - 1, 15)), lang, { month: "short", year: "numeric" });
  return `${p.month} ${p.year}`;
}

/** "640 B", "218 KB", "1,2 MB" (decimal comma in Turkish). */
export function formatBytes(bytes: number, lang: PanelLang): string {
  if (bytes < BYTES_PER_KB) return `${bytes} B`;
  const kb = bytes / BYTES_PER_KB;
  if (kb < BYTES_PER_KB) return `${Math.round(kb)} KB`;
  const mb = (kb / BYTES_PER_KB).toFixed(1);
  return `${lang === "tr" ? mb.replace(".", ",") : mb} MB`;
}
