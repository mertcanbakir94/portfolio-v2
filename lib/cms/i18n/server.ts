import "server-only";
import { cookies } from "next/headers";
import { DEFAULT_PANEL_LANG, PANEL_LANG_COOKIE, PANEL_THEME_COOKIE, isPanelLang, isPanelTheme, type PanelLang, type PanelTheme } from "./index";

export interface PanelPrefs {
  lang: PanelLang;
  theme: PanelTheme;
}

/** The panel language and theme chosen in the chrome (cookies), with Turkish and light as defaults. */
export async function panelPrefs(): Promise<PanelPrefs> {
  const jar = await cookies();
  const lang = jar.get(PANEL_LANG_COOKIE)?.value;
  const theme = jar.get(PANEL_THEME_COOKIE)?.value;
  return { lang: isPanelLang(lang) ? lang : DEFAULT_PANEL_LANG, theme: isPanelTheme(theme) ? theme : "light" };
}
