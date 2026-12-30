/* ============================================================
   Builds the site's content from its two sources: the release
   published in the panel, or the code files in lib/. Pure
   functions; the server entry point is lib/site-content/server.ts.
   ============================================================ */
import { APPROACH, EXPERIENCE, careerFromCode, type Career, type Role } from "@/lib/career";
import { formatYearMonth } from "@/lib/cms/format";
import type { CareerRecord, PhotoRecord, ProjectRecord, ReleaseRecord, RoleRecord, SettingsRecord, StatRecord } from "@/lib/cms/schema";
import { homeOrder } from "@/lib/home-order";
import type { L } from "@/lib/i18n/config";
import { PHOTOS, type Photo } from "@/lib/photos";
import { SITE, STATS } from "@/lib/site";
import { PROJECTS, type Project } from "@/lib/work";
import { markLockedMedia } from "./protected-media";
import type { ProjectCard, PublicSiteContent, SiteContent, SiteIdentity, SiteStat } from "./types";

/** Site content before locks are applied, plus each project's panel id (locks are stored per id). */
export interface BaseContent extends Omit<SiteContent, "locks" | "isFallback"> {
  /** Project slug → panel document id. */
  ids: Record<string, string>;
}

const PRESENT: L = { en: "Present", tr: "Günümüz" };
const STAT_PATTERN = /^([~≈]?)(\d+(?:[.,]\d)?)([+%]?)$/;

/** "~30%" → { prefix: "~", value: 30, suffix: "%" }. A value that is not a number shows as 0 rather than breaking the page. */
export function parseStat(value: string, label: L): SiteStat {
  const match = STAT_PATTERN.exec(value.trim());
  if (!match) return { value: 0, suffix: "", label };
  const [, prefix, digits, suffix] = match;
  return { value: Number(digits.replace(",", ".")), ...(prefix ? { prefix } : {}), suffix, label };
}

export function roleFromRecord(record: RoleRecord): Role {
  const month = (value: string): L => ({ en: formatYearMonth(value, "en"), tr: formatYearMonth(value, "tr") });
  return {
    title: record.title,
    company: record.company,
    start: month(record.start),
    end: record.end === null ? PRESENT : month(record.end),
    summary: record.summary,
    selected: [...record.selected],
    ...(record.links ? { links: { ...record.links } } : {}),
  };
}

const filled = (value: string): boolean => value.trim() !== "";
const filledList = (list: L<string[]>): L<string[]> => ({ en: list.en.filter(filled), tr: list.tr.filter(filled) });
const hasText = (value: L): boolean => filled(value.en) || filled(value.tr);

/**
 * The career lists as the panel stored them. A row left empty in the panel (a new award not written
 * yet) is not shown as an empty pill; a highlight is kept only where it is set.
 */
export function careerFromRecord(record: CareerRecord): Career {
  return {
    productYears: record.productYears,
    carryOver: filledList(record.carryOver),
    awards: record.awards.filter((award) => hasText(award.title)).map(({ first, ...award }) => (first ? { ...award, first } : award)),
    education: record.education,
    skills: record.skills.filter((skill) => hasText(skill.group)).map((skill) => ({ group: skill.group, items: filledList(skill.items) })),
    languages: record.languages.filter((language) => hasText(language.name)),
  };
}

/** A stored project as the site's `Project`: panel-only fields dropped, hidden sections left out. */
export function projectFromRecord(record: ProjectRecord): Project {
  const { status: _status, id: _id, ...rest } = record as ProjectRecord & { id?: unknown };
  return { ...rest, sections: rest.sections.filter((section) => !section.hidden) } as unknown as Project;
}

export function photoFromRecord({ src, width, height, place, year, gear }: PhotoRecord): Photo {
  return { src, width, height, place, year, gear };
}

export function identityFromSettings(settings: SettingsRecord): SiteIdentity {
  return {
    name: settings.name,
    url: settings.url.replace(/\/+$/, ""),
    email: settings.email,
    linkedin: settings.socials.linkedin,
    dribbble: settings.socials.dribbble,
    timeZone: SITE.timeZone,
    role: settings.role,
    location: settings.location,
    currentTitle: settings.currentTitle,
    seoTitle: settings.seoTitle,
    description: settings.description,
    knowsAbout: [...settings.knowsAbout],
    indexable: settings.indexable,
    defaultLocale: settings.locales.default,
  };
}

function identityFromCode(): SiteIdentity {
  return {
    name: SITE.name,
    url: SITE.url,
    email: SITE.email,
    linkedin: SITE.linkedin,
    dribbble: SITE.dribbble,
    timeZone: SITE.timeZone,
    role: SITE.role,
    location: SITE.location,
    currentTitle: SITE.current.title,
    seoTitle: SITE.seoTitle,
    description: SITE.description,
    knowsAbout: [...SITE.knowsAbout],
    indexable: true,
    defaultLocale: "en",
  };
}

/** The content as written in lib/: what the site shows until a release is published. */
export function contentFromCode(): BaseContent {
  return {
    source: "code",
    site: identityFromCode(),
    copy: {},
    stats: STATS.map((stat) => ({ ...stat })),
    approach: APPROACH.map((step) => ({ ...step })),
    roles: EXPERIENCE,
    career: careerFromCode(),
    order: homeOrder(),
    projects: PROJECTS,
    photos: PHOTOS,
    ids: Object.fromEntries(PROJECTS.map((project) => [project.slug, project.slug])),
  };
}

function statFromRecord(stat: StatRecord): SiteStat {
  return parseStat(stat.value, stat.label);
}

export function contentFromRelease(release: ReleaseRecord): BaseContent {
  const { projects, roles, home, settings, photos } = release.snapshot;
  return {
    source: "release",
    site: identityFromSettings(settings),
    copy: home.sections,
    stats: home.stats.map(statFromRecord),
    approach: home.approachSteps.map((step) => ({ title: step.title, body: step.body })),
    roles: roles.map(roleFromRecord),
    career: home.career ? careerFromRecord(home.career) : careerFromCode(),
    order: homeOrder(home.order),
    projects: projects.map(projectFromRecord),
    // Until a photo is published, the placeholders stand in: outside the live site only (visiblePhotos).
    photos: photos?.length ? photos.map(photoFromRecord) : PHOTOS,
    ids: Object.fromEntries(
      projects.map((project) => {
        const id = (project as ProjectRecord & { id?: unknown }).id;
        return [project.slug, typeof id === "string" ? id : project.slug];
      }),
    ),
  };
}

/** Lay the locks (project id → mark of the password) over the content. */
export function withLocks(base: BaseContent, locksById: Record<string, string>, isFallback = false): SiteContent {
  const { ids, ...content } = base;
  const locks = Object.fromEntries(
    content.projects.flatMap((project): [string, string][] => {
      const id = Object.hasOwn(ids, project.slug) ? ids[project.slug] : undefined;
      const mark = id !== undefined && Object.hasOwn(locksById, id) ? locksById[id] : undefined;
      return mark ? [[project.slug, mark]] : [];
    }),
  );
  // A locked project's own images load straight from their gated URL (see protected-media.ts).
  const slugs = new Set(content.projects.map((project) => project.slug));
  const projects = content.projects.map((project) => (Object.hasOwn(locks, project.slug) ? markLockedMedia(project, slugs) : project));
  return { ...content, projects, locks, isFallback };
}

export function cardOf(project: Project, locked: boolean): ProjectCard {
  return {
    slug: project.slug,
    title: project.title,
    company: project.company,
    summary: project.summary,
    platforms: project.platforms,
    live: Boolean(project.live),
    industry: project.industry,
    cover: project.cover,
    locked,
  };
}

/** The part of the content client components may receive: no case-study content, locked or not. */
export function toPublicContent(content: SiteContent): PublicSiteContent {
  return {
    site: content.site,
    copy: content.copy,
    stats: content.stats,
    approach: content.approach,
    cards: content.projects.map((project) => cardOf(project, Object.hasOwn(content.locks, project.slug))),
    order: content.order,
  };
}
