import { PanelProvider } from "@/components/panel/shell/panel-context";
import { PanelShell, type SearchEntry } from "@/components/panel/shell/sidebar";
import { ToastProvider } from "@/components/panel/ui/toast";
import { requireSession } from "@/lib/cms/auth";
import { getSettings, listProjects, listRoles } from "@/lib/cms/content";
import { HOME_SECTIONS } from "@/lib/cms/home-config";
import { COMMON } from "@/lib/cms/i18n/common";
import { panelPrefs } from "@/lib/cms/i18n/server";
import { panelBase } from "@/lib/cms/paths";
import { getPublishState } from "@/lib/cms/services/publish";
import { cms } from "@/lib/cms/server";

/** Everything behind sign-in: the session is checked here and again in every server action. */
export default async function PanelAppLayout({ children }: { children: React.ReactNode }) {
  const session = await requireSession();
  const [{ lang, theme }, base, store] = await Promise.all([panelPrefs(), panelBase(), cms()]);
  const [projects, roles, settings, publish] = await Promise.all([listProjects(store), listRoles(store), getSettings(store), getPublishState(store)]);
  const t = COMMON[lang];

  const searchIndex: SearchEntry[] = [
    { group: "pages", label: t.nav.overview, href: "/" },
    { group: "pages", label: t.nav.projects, href: "/projects" },
    { group: "pages", label: t.nav.home, href: "/home" },
    { group: "pages", label: t.nav.experience, href: "/experience" },
    { group: "pages", label: t.nav.photos, href: "/photos" },
    { group: "pages", label: t.nav.media, href: "/media" },
    { group: "pages", label: t.nav.translations, href: "/translations" },
    { group: "pages", label: t.nav.settings, href: "/settings" },
    ...projects.map((doc): SearchEntry => ({
      group: "projects",
      label: doc.data.title[lang],
      keywords: `${doc.data.title.en} ${doc.data.title.tr} ${doc.data.slug} ${doc.data.company}`,
      href: `/projects/${doc.id}`,
    })),
    ...roles.map((doc): SearchEntry => ({
      group: "roles",
      label: `${doc.data.title[lang]} · ${doc.data.company}`,
      keywords: `${doc.data.title.en} ${doc.data.title.tr}`,
      href: `/experience?role=${doc.id}`,
    })),
    ...HOME_SECTIONS.map((section): SearchEntry => ({ group: "homeSections", label: section.label[lang], keywords: `${section.label.en} ${section.label.tr}`, href: `/home?section=${section.id}` })),
  ];

  return (
    <PanelProvider lang={lang} theme={theme} base={base}>
      <ToastProvider>
        <PanelShell
          projectCount={projects.filter((doc) => doc.data.status === "published").length}
          siteUrl={settings.url}
          user={{ name: settings.name, email: session.email }}
          searchIndex={searchIndex}
          publish={publish}
        >
          {children}
        </PanelShell>
      </ToastProvider>
    </PanelProvider>
  );
}
