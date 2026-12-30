/* Shared Open Graph image pieces (1200×630). Built at compile time with next/og. */
import { readFile } from "node:fs/promises";
import path from "node:path";
import { SITE, hostOf } from "@/lib/site";

export const OG_SIZE = { width: 1200, height: 630 };
export const OG_TYPE = "image/png";

const FONT_DIR = path.join(process.cwd(), "node_modules/geist/dist/fonts/geist-sans");
const LONG_TITLE_CHARS = 22;

/** Geist covers Turkish glyphs (ı, ş, ğ, İ) that the default OG font lacks. */
export async function ogFonts() {
  const [semibold, regular] = await Promise.all([
    readFile(path.join(FONT_DIR, "Geist-SemiBold.ttf")),
    readFile(path.join(FONT_DIR, "Geist-Regular.ttf")),
  ]);
  return [
    { name: "Geist", data: semibold, weight: 600 as const, style: "normal" as const },
    { name: "Geist", data: regular, weight: 400 as const, style: "normal" as const },
  ];
}

interface OgCardProps {
  field: string;
  ink: string;
  kicker: string;
  title: string;
  footer: string;
  /** The site's host, shown bottom right. Pass `hostOf(site.url)` from the site content; defaults to the code constant. */
  host?: string;
}

export function OgCard({ field, ink, kicker, title, footer, host = hostOf(SITE.url) }: OgCardProps) {
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: "64px 72px",
        background: field,
        color: ink,
        fontFamily: "Geist",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 14, fontSize: 28, opacity: 0.8 }}>
        <div style={{ width: 14, height: 14, borderRadius: 999, background: "#ff5a1f" }} />
        {kicker}
      </div>
      <div
        style={{
          display: "flex",
          fontSize: title.length > LONG_TITLE_CHARS ? 104 : 136,
          fontWeight: 600,
          letterSpacing: "-0.02em",
          lineHeight: 0.92,
        }}
      >
        {title}
        <span style={{ color: "#ff5a1f" }}>.</span>
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 28, opacity: 0.75 }}>
        <span>{footer}</span>
        <span>{host}</span>
      </div>
    </div>
  );
}
