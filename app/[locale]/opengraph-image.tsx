import { readFile } from "node:fs/promises";
import path from "node:path";
import { SITE } from "@/lib/site";
import { DEFAULT_LOCALE, isLocale } from "@/lib/i18n/config";
import { OG_SIZE, OG_TYPE } from "@/lib/og";

/* The home page's share image is a fixed design, one picture per locale: the Figma frames
   "OG · Ana sayfa · TR (canlı: /tr)" and "OG · Ana sayfa · EN (canlı: /en)" on the page "Website · Paylaşım görseli",
   exported at 1200×630 into lib/og-assets/home-<locale>.png. */
const imagePath = (locale: string): string => path.join(process.cwd(), `lib/og-assets/home-${locale}.png`);

// Next reads `alt` as a static export, so it cannot follow the locale; it stays in English for both.
export const alt = `${SITE.name} — Senior UX/UI Designer`;
export const size = OG_SIZE;
export const contentType = OG_TYPE;

export default async function Image({ params }: { params: Promise<{ locale: string }> }): Promise<Response> {
  const { locale: raw } = await params;
  const locale = isLocale(raw) ? raw : DEFAULT_LOCALE;
  const png = await readFile(imagePath(locale));
  return new Response(new Uint8Array(png), { headers: { "Content-Type": OG_TYPE } });
}
