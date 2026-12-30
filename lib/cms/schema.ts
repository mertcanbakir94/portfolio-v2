/* ============================================================
   Content model of the panel: every document the panel stores is
   validated here before it is written (system boundary).
   Server code imports the schemas; client components import the
   types only (`import type`), so the site's content stays out of
   the panel's client bundle.
   ============================================================ */
import { z } from "zod";
import { CLIP_MIME } from "@/lib/clip-limits";
import { PHOTO_FOCAL_MAX, PHOTO_GEAR_MAX } from "@/lib/photo-limits";
import { SECTION_TYPES } from "@/lib/case-study/types";
import { HEX_COLOR_PATTERN } from "@/lib/cms/theme";
import { HOME_ORDER } from "@/lib/home-order";
import { INDUSTRIES } from "@/lib/work-types";

export const CMS_LOCALES = ["en", "tr"] as const;
export type CmsLocale = (typeof CMS_LOCALES)[number];

/** The site's own list, not a copy: an industry added there is valid in the panel at once, and the two cannot drift apart. */
export const INDUSTRY_IDS: typeof INDUSTRIES = INDUSTRIES;
export const BAND_TONES = ["paper", "surface", "mist", "ink", "brand", "accent"] as const;
export const PROJECT_STATUSES = ["published", "archived"] as const;
export type ProjectStatus = (typeof PROJECT_STATUSES)[number];

/** Soft limits shown as counters in the editor. The schema itself allows more, so real copy is never cut. */
export const LIMITS = {
  seoTitle: 60,
  seoDescription: 160,
  heroLead: 120,
  sectionLead: 320,
  roleSummary: 320,
  altText: 125,
  stats: 4,
  statValue: 12,
  people: 12,
  careerRows: 20,
  tools: 12,
  toolName: 40,
  photos: 60,
  photoPlace: 60,
  photoGear: PHOTO_GEAR_MAX,
  photoFocal: PHOTO_FOCAL_MAX,
} as const;

const HARD_TEXT_MAX = 4000;
const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const YEAR_MONTH_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/;
const STAT_VALUE_PATTERN = /^[~≈]?\d{1,4}(?:[.,]\d)?[+%]?$/;

const text = (max = HARD_TEXT_MAX) => z.string().trim().max(max);

/** A value in every site language; either side may be empty (the panel reports it as a missing translation). */
export const localizedSchema = z.object({ en: text(), tr: text() });
export type Localized = z.infer<typeof localizedSchema>;

/** A value that must be filled in both languages. */
export const requiredLocalizedSchema = z.object({
  en: text().min(1, "required"),
  tr: text().min(1, "required"),
});

export const localizedListSchema = z.object({
  en: z.array(text(160)).max(40),
  tr: z.array(text(160)).max(40),
});
export type LocalizedList = z.infer<typeof localizedListSchema>;

/* ---------- projects ---------- */

export const mediaRefSchema = z.looseObject({
  src: z.string().max(400).optional(),
  alt: localizedSchema,
  ratio: z.string().max(40),
});
export type MediaRef = z.infer<typeof mediaRefSchema>;

export const sectionSchema = z.looseObject({
  type: z.enum(SECTION_TYPES),
  id: z.string().max(64).optional(),
  tag: localizedSchema.optional(),
  title: localizedSchema.optional(),
  titleMuted: localizedSchema.optional(),
  lead: localizedSchema.optional(),
  note: localizedSchema.optional(),
  chips: localizedListSchema.optional(),
  tone: z.enum(BAND_TONES).optional(),
  split: z.enum(["start", "end"]).optional(),
  asideSide: z.enum(["start", "end"]).optional(),
  aside: mediaRefSchema.optional(),
  /** Kept in the editor but left off the site. */
  hidden: z.boolean().optional(),
  /** Content blocks: the panel edits their copy, images and list items (lib/cms/block-editor.ts); their layout settings come from code. */
  blocks: z.array(z.looseObject({ kind: z.string() })).optional(),
});
export type SectionRecord = z.infer<typeof sectionSchema>;

export const coverSchema = z.looseObject({
  field: z.string().max(40),
  ink: z.string().max(40),
  motif: z.string().max(40),
  subtitle: localizedSchema.optional(),
  /** Standard 4:3 cover (project card). */
  src: z.string().max(400).optional(),
  /** Wide 21:9 cover (featured project card). */
  wideSrc: z.string().max(400).optional(),
  /** The cover image itself carries the project's name; the work card then does not print it again. */
  titled: z.boolean().optional(),
  alt: localizedSchema.optional(),
});

const hexColor = z.string().regex(HEX_COLOR_PATTERN, "color");

export const projectSchema = z.looseObject({
  slug: z.string().min(1).max(80).regex(SLUG_PATTERN, "slug"),
  status: z.enum(PROJECT_STATUSES),
  title: requiredLocalizedSchema,
  company: text(120),
  period: localizedSchema.optional(),
  industry: z.enum(INDUSTRY_IDS),
  platforms: localizedListSchema,
  role: localizedSchema,
  team: localizedSchema.optional(),
  summary: localizedSchema,
  seo: z.object({ title: localizedSchema, description: localizedSchema }),
  glance: z.object({ challenge: localizedSchema, approach: localizedSchema, outcome: localizedSchema }),
  sections: z.array(sectionSchema).max(60),
  tags: localizedListSchema,
  cover: coverSchema,
  /** The live product (store page or website), linked from the hero and the closing band. Only https links are let through; the button needs its text in both languages. */
  live: z
    .object({ href: z.string().trim().max(400).regex(/^https:\/\/[^\s"'<>]+$/, "https"), label: requiredLocalizedSchema })
    .optional(),
  /** What the work covered, e.g. "Mobile UI and design system"; shown in the case study's hero in place of the company. */
  scope: localizedSchema.optional(),
  /** Design tools, shown in the hero as "Figma · FigJam". */
  tools: z.array(text(LIMITS.toolName).min(1, "required")).max(LIMITS.tools).optional(),
  /** The overview band of the "bands" layout: a big statement (with a muted second half) and an image beside it. Without it the band shows the glance texts. */
  overview: z
    .looseObject({ statement: localizedSchema, statementMuted: localizedSchema.optional(), media: mediaRefSchema.optional() })
    .optional(),
  /** A short note under the hero, e.g. that screens are recreated under NDA. */
  note: localizedSchema.optional(),
  /** The project in numbers, in the strip under the hero ("191 phone screens"). The value is free text: a number counts up, anything else is shown as written. */
  stats: z.array(z.object({ value: text(LIMITS.statValue), label: localizedSchema })).max(LIMITS.stats).optional(),
  /** The people behind the project, as name tags in the hero; a tag with a profile link opens it. */
  people: z.array(z.object({ name: text(80), href: z.string().trim().max(300).optional() })).max(LIMITS.people).optional(),
  /** The device render beside the title in the case study's hero. */
  heroArt: mediaRefSchema.optional(),
  /** Colours of the "bands" layout; without them it takes the cover's colours. */
  theme: z
    .object({ brand: hexColor, brandInk: hexColor, accent: hexColor, accentInk: hexColor, primary: hexColor.optional(), primaryInk: hexColor.optional() })
    .optional(),
});
export type ProjectRecord = z.infer<typeof projectSchema>;

/** What "Proje ekle" asks for; the rest starts empty. */
export const newProjectSchema = z.object({
  title: requiredLocalizedSchema,
  slug: projectSchema.shape.slug,
  industry: z.enum(INDUSTRY_IDS),
  company: text(120),
});
export type NewProjectInput = z.infer<typeof newProjectSchema>;

/* ---------- project locks ---------- */

export const PROJECT_PASSWORD_MIN = 8;
export const PROJECT_PASSWORD_MAX = 200;

/** One project's lock: only the scrypt hash of its password is kept. */
export const projectLockSchema = z.object({
  hash: z.string().min(1).max(400),
  updatedAt: z.iso.datetime(),
});

/** Project id → lock. Stored on its own, never inside a published release. */
export const accessSchema = z.object({
  projects: z.record(z.string().min(1).max(80), projectLockSchema),
});
export type AccessRecord = z.infer<typeof accessSchema>;

/* ---------- experience ---------- */

export const roleSchema = z
  .object({
    title: requiredLocalizedSchema,
    company: text(120).min(1, "required"),
    /** "YYYY-MM" */
    start: z.string().regex(YEAR_MONTH_PATTERN, "date"),
    /** "YYYY-MM", or null while the role is current. */
    end: z.string().regex(YEAR_MONTH_PATTERN, "date").nullable(),
    summary: localizedSchema,
    /** Project slugs or plain project names shown as chips under the role. */
    selected: z.array(text(80).min(1)).max(24),
    /**
     * Entry of `selected` → its public page, for chips without a case study. Absent in roles saved before
     * the panel edited links: the site then uses the links in lib/career.ts (PROJECT_LINKS).
     */
    links: z.record(z.string().max(80), z.string().trim().max(400).regex(/^https:\/\/[^\s"'<>]+$/, "url")).optional(),
  })
  .refine((role) => role.end === null || role.end >= role.start, { path: ["end"], message: "endBeforeStart" });
export type RoleRecord = z.infer<typeof roleSchema>;

/* ---------- home page ---------- */

export const HOME_SECTION_IDS = ["hero", "work", "approach", "experience", "roots", "caps", "photos", "contact", "footer"] as const;
export type HomeSectionId = (typeof HOME_SECTION_IDS)[number];

export const statSchema = z.object({
  id: z.string().min(1).max(40),
  value: z.string().trim().regex(STAT_VALUE_PATTERN, "statValue"),
  label: localizedSchema,
});
export type StatRecord = z.infer<typeof statSchema>;

export const approachStepSchema = z.object({
  id: z.string().min(1).max(40),
  title: localizedSchema,
  body: localizedSchema,
});
export type ApproachStepRecord = z.infer<typeof approachStepSchema>;

/**
 * The career lists of the home page: "Köklerim" (the big figure, what industrial design brings, awards,
 * education) and "Yetkinlikler" (capability groups, languages). Missing in documents saved before the
 * panel edited them; the site then shows the lists in lib/career.ts.
 */
export const careerSchema = z.object({
  /** The big figure on the product design card, e.g. "7+": the "+" is set in the accent colour. */
  productYears: text(12),
  carryOver: localizedListSchema,
  awards: z
    .array(z.object({ year: text(20), title: localizedSchema, result: localizedSchema, /** a first place, highlighted */ first: z.boolean().optional() }))
    .max(LIMITS.careerRows),
  education: z.object({ degree: localizedSchema, school: localizedSchema, period: text(40) }),
  skills: z.array(z.object({ group: localizedSchema, items: localizedListSchema })).max(LIMITS.careerRows),
  languages: z.array(z.object({ name: localizedSchema, level: localizedSchema })).max(LIMITS.careerRows),
});
export type CareerRecord = z.infer<typeof careerSchema>;

export const homeSchema = z.object({
  /** Section id → field key → text in both languages (fields are listed in lib/cms/home-config.ts). */
  sections: z.record(z.enum(HOME_SECTION_IDS), z.record(z.string().max(40), localizedSchema)),
  stats: z.array(statSchema).max(LIMITS.stats),
  approachSteps: z.array(approachStepSchema).max(8),
  career: careerSchema.optional(),
  /** The sections between the hero and the footer, top to bottom. Missing until they are moved: the page then has its own order (lib/home-order.ts). */
  order: z.array(z.enum(HOME_ORDER)).max(HOME_ORDER.length).optional(),
});
export type HomeRecord = z.infer<typeof homeSchema>;

/* ---------- settings ---------- */

const httpsUrl = z.url({ protocol: /^https?$/, error: "url" }).max(300);

export const settingsSchema = z.object({
  name: text(120).min(1, "required"),
  email: z.email("email").max(200),
  url: httpsUrl,
  indexable: z.boolean(),
  role: localizedSchema,
  location: localizedSchema,
  currentTitle: localizedSchema,
  seoTitle: localizedSchema,
  description: localizedSchema,
  knowsAbout: z.array(text(80).min(1)).max(30),
  socials: z.object({ linkedin: httpsUrl.or(z.literal("")), dribbble: httpsUrl.or(z.literal("")) }),
  locales: z.object({ default: z.enum(CMS_LOCALES) }),
});
export type SettingsRecord = z.infer<typeof settingsSchema>;

/* ---------- media ---------- */

export const MEDIA_MIME_TYPES = ["image/jpeg", "image/png", "image/webp", "image/svg+xml", CLIP_MIME] as const;
export type MediaMime = (typeof MEDIA_MIME_TYPES)[number];
export const MEDIA_MAX_BYTES = 10 * 1024 * 1024;

export const mediaSchema = z.object({
  name: z.string().min(1).max(160),
  /** Public URL of the file: /work/<slug>/<file> for files shipped with the site, the storage URL for uploads. */
  url: z.string().min(1).max(600),
  /** Storage key for uploaded files; absent for files that ship in /public. */
  key: z.string().max(300).optional(),
  mime: z.enum(MEDIA_MIME_TYPES),
  size: z.number().int().nonnegative(),
  width: z.number().int().positive().optional(),
  height: z.number().int().positive().optional(),
  /** Project slug the file belongs to, or "" for site-wide files. */
  project: z.string().max(80),
  createdAt: z.iso.datetime(),
});
export type MediaRecord = z.infer<typeof mediaSchema>;

/* ---------- photographs ---------- */

/**
 * How a photo was taken, read from the file on upload (components/panel/photos/camera-info.ts). The focal
 * length is a bare number ("35"); the site adds the unit (lib/photos.ts).
 */
export const photoGearSchema = z.object({
  camera: text(LIMITS.photoGear).default(""),
  lens: text(LIMITS.photoGear).default(""),
  focalLength: text(LIMITS.photoFocal).default(""),
});
export type PhotoGear = z.infer<typeof photoGearSchema>;

const photoYearSchema = text(4).regex(/^(?:\d{4})?$/, "year");

/** What an upload brings along from the original file: the year it was taken, and with what. */
export const photoShotSchema = z.object({ year: photoYearSchema.default(""), gear: photoGearSchema.prefault({}) });
export type PhotoShot = z.infer<typeof photoShotSchema>;

/** What is written about a photo in the panel. All of it may be empty: a photo is uploaded first and described later. */
export const photoDetailsSchema = z.object({
  /** Where it was taken; the site shows it with the year under the enlarged photo. */
  place: localizedSchema,
  year: photoYearSchema,
  gear: photoGearSchema.prefault({}),
  /** Kept in the panel, left out of the site. */
  hidden: z.boolean(),
});
export type PhotoDetails = z.infer<typeof photoDetailsSchema>;

export const photoSchema = photoDetailsSchema.extend({
  id: z.string().regex(/^[a-z0-9][a-z0-9-]{0,79}$/),
  /** URL and storage key of the file. Photo files are not part of the media library. */
  src: z.string().min(1).max(600),
  key: z.string().min(1).max(300),
  width: z.number().int().positive(),
  height: z.number().int().positive(),
  /** Version of this photo, for saves from an editor that was opened earlier. */
  updatedAt: z.iso.datetime(),
});
export type PhotoRecord = z.infer<typeof photoSchema>;

/** The photographs of the home page: one document. Missing until the first photo is added. */
export const photosSchema = z.object({ photos: z.array(photoSchema).max(LIMITS.photos) });
export type PhotosRecord = z.infer<typeof photosSchema>;

/* ---------- activity and releases ---------- */

export const ACTIVITY_AREAS = ["project", "home", "role", "photo", "media", "settings", "release"] as const;
export const ACTIVITY_ACTIONS = ["create", "update", "delete", "archive", "restore", "reorder", "upload", "replace", "publish", "lock", "unlock"] as const;

export const activitySchema = z.object({
  at: z.iso.datetime(),
  area: z.enum(ACTIVITY_AREAS),
  action: z.enum(ACTIVITY_ACTIONS),
  /** What changed, in plain words: a project title, a file name, a section name. */
  subject: z.string().max(200),
});
export type ActivityRecord = z.infer<typeof activitySchema>;

export const releaseSchema = z.object({
  publishedAt: z.iso.datetime(),
  changeCount: z.number().int().nonnegative(),
  snapshot: z.object({
    projects: z.array(projectSchema),
    roles: z.array(roleSchema),
    home: homeSchema,
    settings: settingsSchema,
    /** Missing in releases published before the panel had photographs. */
    photos: z.array(photoSchema).optional(),
  }),
});
export type ReleaseRecord = z.infer<typeof releaseSchema>;

/**
 * Files taken out of the library (replaced or deleted) while the published release still shows them.
 * Their bytes stay until a publish no longer needs them (lib/cms/services/media.ts, pruneRetiredFiles).
 */
export const retiredFileSchema = z.object({ key: z.string().min(1).max(300), url: z.string().min(1).max(2000) });
export type RetiredFile = z.infer<typeof retiredFileSchema>;
export const retiredFilesSchema = z.object({ files: z.array(retiredFileSchema).max(1000) });
export type RetiredFilesRecord = z.infer<typeof retiredFilesSchema>;
