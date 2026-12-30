import type { Metadata } from "next";
import { VIDEO_ACCEPT } from "@/components/panel/media/clip/compress-clip";
import { MediaView } from "@/components/panel/media/media-view";
import { parseFilters, type MediaItem, type ProjectOption } from "@/components/panel/media/model";
import { listMedia, listProjects } from "@/lib/cms/content";
import type { PanelLang } from "@/lib/cms/i18n";
import { MEDIA } from "@/lib/cms/i18n/media";
import { panelPrefs } from "@/lib/cms/i18n/server";
import { MEDIA_MAX_BYTES, MEDIA_MIME_TYPES, type Localized, type MediaRecord, type ProjectRecord } from "@/lib/cms/schema";
import { cms } from "@/lib/cms/server";
import { isSiteFile, mediaUsageIndex, type MediaUsage } from "@/lib/cms/services/media";
import type { StoredDoc } from "@/lib/cms/store/types";

interface MediaPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export async function generateMetadata(): Promise<Metadata> {
  const { lang } = await panelPrefs();
  return { title: MEDIA[lang].title };
}

function titleIn(title: Localized, lang: PanelLang): string {
  return title[lang] || title.en;
}

/** Every project, plus any folder that holds files but is not (or no longer) a project in the panel. */
function projectOptions(projects: readonly StoredDoc<ProjectRecord>[], media: readonly StoredDoc<MediaRecord>[], lang: PanelLang): ProjectOption[] {
  const known = projects.map((doc) => ({ slug: doc.data.slug, title: titleIn(doc.data.title, lang), isProject: true }));
  const knownSlugs = new Set(known.map((option) => option.slug));
  const orphaned = [...new Set(media.map((doc) => doc.data.project))].filter((slug) => slug !== "" && !knownSlugs.has(slug));
  return [...known, ...orphaned.map((slug) => ({ slug, title: slug, isProject: false }))];
}

function toItem(doc: StoredDoc<MediaRecord>, usageOf: (url: string) => MediaUsage[], titles: ReadonlyMap<string, string>, lang: PanelLang): MediaItem {
  const { key: _key, ...record } = doc.data;
  const usage = usageOf(record.url);
  return {
    ...record,
    id: doc.id,
    projectTitle: titles.get(record.project) ?? "",
    isSiteFile: isSiteFile(doc.data),
    isCover: usage.some((entry) => entry.isCover),
    usedBy: usage.map((entry) => titleIn(entry.title, lang)),
  };
}

export default async function MediaPage({ searchParams }: MediaPageProps) {
  const [params, { lang }, store] = await Promise.all([searchParams, panelPrefs(), cms()]);
  const [media, projects] = await Promise.all([listMedia(store), listProjects(store)]);
  const options = projectOptions(projects, media, lang);
  const titles = new Map(options.map((option) => [option.slug, option.title]));
  const usageOf = mediaUsageIndex(projects);

  return (
    <MediaView
      items={media.map((doc) => toItem(doc, usageOf, titles, lang))}
      projects={options}
      initialFilters={parseFilters(params)}
      maxBytes={MEDIA_MAX_BYTES}
      accept={[...MEDIA_MIME_TYPES, VIDEO_ACCEPT].join(",")}
    />
  );
}
