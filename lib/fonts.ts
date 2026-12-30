import localFont from "next/font/local";

/*
 * Geist Mono for the site and the panel, without a preload. The package's own GeistMono export preloads its
 * 70 kB file on every page, where it competes with the sans font and the first paint on a phone,
 * yet only a few small labels use it (menu numbers, media captions). Without a preload it loads
 * when one of them is first drawn; the fallback stack covers that moment.
 * Same file, variable and fallback as `geist/font/mono`. Both layouts use this one: with the package's
 * preloading export in either, the build preloaded the file on every page of both.
 */
export const GeistMonoLazy = localFont({
  src: "../node_modules/geist/dist/fonts/geist-mono/GeistMono-Variable.woff2",
  variable: "--font-geist-mono",
  preload: false,
  adjustFontFallback: false,
  fallback: ["ui-monospace", "SFMono-Regular", "Roboto Mono", "Menlo", "Monaco", "Liberation Mono", "DejaVu Sans Mono", "Courier New", "monospace"],
  weight: "100 900",
});
