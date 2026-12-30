import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";
import { ScrollKeeper } from "@/components/providers/scroll-keeper";
import { ZoomLock } from "@/components/providers/zoom-lock";
import { GeistMonoLazy } from "@/lib/fonts";
import { GeistSans } from "geist/font/sans";
import "./panel.css";
import { panelPrefs } from "@/lib/cms/i18n/server";
import { BOX_SCROLL_ATTR, needsBoxScroll } from "@/lib/box-scroll";
import { LOCKED_VIEWPORT } from "@/lib/viewport";

/* The panel is a second root layout (the site's is app/[locale]/layout.tsx): its own <html>,
   its own stylesheet and tokens. It is never indexed. */
export const metadata: Metadata = {
  title: { default: "Panel · Mert Can Bakır", template: "%s · Panel" },
  robots: { index: false, follow: false, nocache: true },
};

export const viewport: Viewport = LOCKED_VIEWPORT;

export default async function PanelRootLayout({ children }: { children: React.ReactNode }) {
  const { lang, theme } = await panelPrefs();
  const isBoxScroll = needsBoxScroll((await headers()).get("user-agent"));
  return (
    <html lang={lang} className={`${GeistSans.variable} ${GeistMonoLazy.variable}${theme === "dark" ? " dark" : ""}`} {...{ [BOX_SCROLL_ATTR]: isBoxScroll || undefined }}>
      <body>
        <ZoomLock />
        <ScrollKeeper />
        {children}
      </body>
    </html>
  );
}
