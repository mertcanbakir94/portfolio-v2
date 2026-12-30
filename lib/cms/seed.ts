/* ============================================================
   First-run content of the panel: the site's current content,
   read from lib/ (projects, career, dictionary, site) and the
   images under public/work.
   Project statuses follow the site as it is today: Tovivu is
   published, the parked case studies start in the archive and can
   be published from the panel one by one.
   ============================================================ */
import { readdir, stat } from "node:fs/promises";
import path from "node:path";
import { APPROACH, EXPERIENCE, careerFromCode, linksFor } from "@/lib/career";
import { HOME_SECTIONS } from "@/lib/cms/home-config";
import { sectionCopyFromCode } from "@/lib/cms/home-copy";
import {
  homeSchema,
  mediaSchema,
  projectSchema,
  roleSchema,
  settingsSchema,
  type HomeRecord,
  type MediaMime,
  type MediaRecord,
  type ProjectRecord,
  type ProjectStatus,
  type RoleRecord,
  type SettingsRecord,
} from "@/lib/cms/schema";
import { DOPINGER } from "@/lib/projects/archive/dopinger";
import { HOLACON } from "@/lib/projects/archive/holacon";
import { ONLINE_HEALTHCARE_PLATFORM } from "@/lib/projects/archive/online-healthcare-platform";
import { SIPSAK_KURYE } from "@/lib/projects/archive/sipsak-kurye";
import { WORKTIVITY } from "@/lib/projects/archive/worktivity";
import { CAREGARDEN } from "@/lib/projects/caregarden";
import { TOVIVU } from "@/lib/projects/tovivu";
import { SWIPIX } from "@/lib/projects/swipix";
import { UYAR_GLOBAL } from "@/lib/projects/uyar-global";
import { SITE, STATS } from "@/lib/site";
import type { Project } from "@/lib/work";
import { withMedia } from "@/lib/work-media";

export interface SeedDoc<T> {
  id: string;
  data: T;
}

export interface SeedContent {
  projects: SeedDoc<ProjectRecord>[];
  roles: SeedDoc<RoleRecord>[];
  media: SeedDoc<MediaRecord>[];
  home: HomeRecord;
  settings: SettingsRecord;
}

const SEED_PROJECTS: { project: Project; status: ProjectStatus }[] = [
  { project: TOVIVU, status: "published" },
  { project: CAREGARDEN, status: "published" },
  { project: UYAR_GLOBAL, status: "published" },
  { project: SWIPIX, status: "published" },
  { project: ONLINE_HEALTHCARE_PLATFORM, status: "archived" },
  { project: HOLACON, status: "archived" },
  { project: SIPSAK_KURYE, status: "archived" },
  { project: WORKTIVITY, status: "archived" },
  { project: DOPINGER, status: "archived" },
];

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const MIME_BY_EXTENSION: Record<string, MediaMime> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".mp4": "video/mp4",
};

/** A plain JSON copy, so nothing is shared with the source modules. */
function plain<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

export function slugify(value: string): string {
  return value
    .toLocaleLowerCase("tr") // "İ" → "i", "I" → "ı" (plain toLowerCase leaves a combining dot on "İ")
    .replace(/ı/g, "i")
    .replace(/ğ/g, "g")
    .replace(/ü/g, "u")
    .replace(/ş/g, "s")
    .replace(/ö/g, "o")
    .replace(/ç/g, "c")
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

/** "Sep 2025" → "2025-09" */
export function toYearMonth(label: string): string {
  const [month, year] = label.trim().split(/\s+/);
  const index = MONTHS.indexOf(month);
  if (index < 0 || !/^\d{4}$/.test(year ?? "")) throw new Error(`Unrecognised date in career data: "${label}"`);
  return `${year}-${String(index + 1).padStart(2, "0")}`;
}

function seedProjects(): SeedDoc<ProjectRecord>[] {
  return SEED_PROJECTS.map(({ project, status }) => ({
    id: project.slug,
    data: projectSchema.parse(plain({ ...project, sections: withMedia(project.slug, project.sections), status })),
  }));
}

function seedRoles(): SeedDoc<RoleRecord>[] {
  return EXPERIENCE.map((role) => ({
    id: slugify(role.company),
    data: roleSchema.parse({
      title: role.title,
      company: role.company,
      start: toYearMonth(role.start.en),
      end: toYearMonth(role.end.en),
      summary: role.summary,
      selected: [...role.selected],
      links: linksFor(role.selected),
    }),
  }));
}

function statValue(stat: (typeof STATS)[number]): string {
  return `${stat.prefix ?? ""}${stat.value}${stat.suffix}`;
}

function seedHome(): HomeRecord {
  const sections = Object.fromEntries(HOME_SECTIONS.map((section) => [section.id, sectionCopyFromCode(section)]));
  return homeSchema.parse({
    sections,
    stats: STATS.map((stat, index) => ({ id: `stat-${index + 1}`, value: statValue(stat), label: stat.label })),
    approachSteps: APPROACH.map((step, index) => ({ id: `step-${index + 1}`, title: step.title, body: step.body })),
    career: careerFromCode(),
  });
}

function seedSettings(): SettingsRecord {
  return settingsSchema.parse({
    name: SITE.name,
    email: SITE.email,
    url: SITE.url,
    indexable: true,
    role: SITE.role,
    location: SITE.location,
    currentTitle: SITE.current.title,
    seoTitle: SITE.seoTitle,
    description: SITE.description,
    knowsAbout: [...SITE.knowsAbout],
    socials: { linkedin: SITE.linkedin, dribbble: SITE.dribbble },
    locales: { default: "en" },
  });
}

/** The images and clips that ship with the site: assets/work/<slug>/<file>, served at /work/<slug>/<file>. */
async function seedMedia(publicDir: string): Promise<SeedDoc<MediaRecord>[]> {
  const workDir = path.join(publicDir, "work");
  const folders = await readdir(workDir, { withFileTypes: true }).catch(() => []);
  const perFolder = await Promise.all(
    folders
      .filter((entry) => entry.isDirectory())
      .map(async (folder) => {
        const files = await readdir(path.join(workDir, folder.name));
        const known = files.filter((file) => path.extname(file).toLowerCase() in MIME_BY_EXTENSION).sort();
        return Promise.all(
          known.map(async (file): Promise<SeedDoc<MediaRecord>> => {
            const info = await stat(path.join(workDir, folder.name, file));
            return {
              id: slugify(`${folder.name}-${file}`),
              data: mediaSchema.parse({
                name: file,
                url: `/work/${folder.name}/${file}`,
                mime: MIME_BY_EXTENSION[path.extname(file).toLowerCase()],
                size: info.size,
                project: folder.name,
                createdAt: info.mtime.toISOString(),
              }),
            };
          }),
        );
      }),
  );
  return perFolder.flat();
}

/** `publicDir` holds the work/<slug>/ folders: assets/ (served by app/work/[slug]/[file]/route.ts, behind the case-study locks). */
export async function buildSeed(publicDir: string = path.join(process.cwd(), "assets")): Promise<SeedContent> {
  return {
    projects: seedProjects(),
    roles: seedRoles(),
    media: await seedMedia(publicDir),
    home: seedHome(),
    settings: seedSettings(),
  };
}
