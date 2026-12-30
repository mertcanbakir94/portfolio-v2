import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { PanelProvider } from "@/components/panel/shell/panel-context";
import { authConfigured, getSession } from "@/lib/cms/auth";
import { panelPrefs } from "@/lib/cms/i18n/server";
import { LOGIN } from "@/lib/cms/i18n/screens";
import { panelBase, panelPath } from "@/lib/cms/paths";
import { LoginForm } from "./login-form";

export async function generateMetadata(): Promise<Metadata> {
  const { lang } = await panelPrefs();
  return { title: LOGIN[lang].title };
}

export default async function LoginPage() {
  if (await getSession()) redirect(await panelPath("/"));
  const [{ lang, theme }, base] = await Promise.all([panelPrefs(), panelBase()]);
  return (
    <PanelProvider lang={lang} theme={theme} base={base}>
      <LoginForm configured={authConfigured()} canEmailReset={false} />
    </PanelProvider>
  );
}
