import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProjectEditor } from "@/components/panel/projects/project-editor";
import type { EditorOptions, MediaOption, ProjectLockState } from "@/components/panel/projects/types";
import { SECTION_META } from "@/lib/case-study/sections";
import { SECTION_TYPES } from "@/lib/case-study/types";
import { requireSession } from "@/lib/cms/auth";
import { getProject, getSettings, listMedia } from "@/lib/cms/content";
import { PROJECTS } from "@/lib/cms/i18n/projects";
import { panelPrefs } from "@/lib/cms/i18n/server";
import { isEditorTab } from "@/lib/cms/projects-editor";
import { BAND_TONES, INDUSTRY_IDS, LIMITS, PROJECT_PASSWORD_MAX, PROJECT_PASSWORD_MIN, type MediaRecord, type ProjectRecord } from "@/lib/cms/schema";
import { cms } from "@/lib/cms/server";
import { listProjectLocks } from "@/lib/cms/services/access";
import { isSafeDocId, type StoredDoc } from "@/lib/cms/store/types";
import { INDUSTRY_LABEL } from "@/lib/work";

interface ProjectEditorPageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

/** What the editor needs from the schema and the site, passed as plain props so neither reaches the client bundle. */
const EDITOR_OPTIONS: EditorOptions = {
  limits: { sectionLead: LIMITS.sectionLead, altText: LIMITS.altText, seoTitle: LIMITS.seoTitle, seoDescription: LIMITS.seoDescription },
  password: { min: PROJECT_PASSWORD_MIN, max: PROJECT_PASSWORD_MAX },
  tones: [...BAND_TONES],
  industries: INDUSTRY_IDS.map((id) => ({ id, label: INDUSTRY_LABEL[id] })),
  sectionTypes: SECTION_TYPES.map((type) => ({ type, title: SECTION_META[type].title })),
};

function toMediaOption(doc: StoredDoc<MediaRecord>): MediaOption {
  const { name, url, mime, size, width, height } = doc.data;
  return { id: doc.id, name, url, mime, size, ...(width && height ? { width, height } : {}) };
}

/** Whether the project has a password and when it last changed. Nothing derived from the password leaves the server. */
async function loadLock(id: string): Promise<ProjectLockState | null> {
  const locks = await listProjectLocks(await cms());
  return Object.hasOwn(locks, id) ? { updatedAt: locks[id].updatedAt } : null;
}

async function loadProject(id: string): Promise<StoredDoc<ProjectRecord> | null> {
  if (!isSafeDocId(id)) return null;
  return getProject(await cms(), id);
}

export async function generateMetadata({ params }: ProjectEditorPageProps): Promise<Metadata> {
  await requireSession();
  const [{ id }, { lang }] = await Promise.all([params, panelPrefs()]);
  const doc = await loadProject(id);
  return { title: doc ? doc.data.title[lang] || doc.data.title.en : PROJECTS[lang].list.title };
}

/** The project editor. The open tab lives in the URL (?tab=general|case|cover|seo). */
export default async function ProjectEditorPage({ params, searchParams }: ProjectEditorPageProps) {
  await requireSession();
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const doc = await loadProject(id);
  if (!doc) notFound();

  const store = await cms();
  const [settings, media, lock] = await Promise.all([getSettings(store), listMedia(store), loadLock(doc.id)]);
  const projectMedia = media.filter((item) => item.data.project === doc.data.slug || item.data.project === doc.id).map(toMediaOption);
  const tab = Array.isArray(query.tab) ? query.tab[0] : query.tab;

  return (
    <ProjectEditor
      key={doc.id}
      id={doc.id}
      project={doc.data}
      updatedAt={doc.updatedAt}
      lock={lock}
      nowIso={new Date().toISOString()}
      siteUrl={settings.url}
      siteName={settings.name}
      media={projectMedia}
      options={EDITOR_OPTIONS}
      initialTab={isEditorTab(tab) ? tab : "general"}
    />
  );
}
