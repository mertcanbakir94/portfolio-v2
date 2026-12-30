/* ============================================================
   Selected work (EN/TR): Tovivu, CareGarden and Uyar Global. Tovivu's case study
   (lib/projects/tovivu.ts, the "bands" layout) is the format every
   project added from here on follows. The earlier case studies are
   parked in lib/projects/archive.
   Scope, roles and numbers come from the CV.
   Each case study is a list of modular sections (lib/case-study/types.ts);
   add research, flows, wireframes or screens as real material becomes
   available. Covers are drawn in code until real screens exist: set
   `cover.src` to a file under /public/work/<slug>/ to replace them.

   This file holds the case studies themselves, so it is for the
   server only. Client components take types, labels and list
   helpers from lib/work-types.ts (re-exported here) and receive
   project cards through the site content provider.
   ============================================================ */
import { withMedia } from "@/lib/work-media";
import { CAREGARDEN } from "@/lib/projects/caregarden";
import { TOVIVU } from "@/lib/projects/tovivu";
import { SWIPIX } from "@/lib/projects/swipix";
import { UYAR_GLOBAL } from "@/lib/projects/uyar-global";
import { activeIndustries, findBySlug, isActiveIndustry, neighbourOf, positionOf, siblingOf, type Industry, type Project } from "@/lib/work-types";

export {
  INDUSTRIES,
  INDUSTRY_LABEL,
  activeIndustries,
  findBySlug,
  isActiveIndustry,
  neighbourOf,
  positionOf,
  siblingOf,
  type Cover,
  type CoverArt,
  type Industry,
  type Motif,
  type Project,
  type ProjectOverview,
  type Stat,
} from "@/lib/work-types";

/** The work list, in the order shown: the first project gets the wide, featured card. */
const BASE_PROJECTS: Project[] = [TOVIVU, CAREGARDEN, UYAR_GLOBAL, SWIPIX];

/** Projects with their per-stage visual slots merged in (lib/work-media.ts). */
export const PROJECTS: Project[] = BASE_PROJECTS.map((p) => ({ ...p, sections: withMedia(p.slug, p.sections) }));

export function getProject(slug: string | null | undefined): Project | undefined {
  return findBySlug(PROJECTS, slug);
}

export function projectIndex(slug: string): number {
  return positionOf(PROJECTS, slug);
}

/** The project before or after this one in the list, wrapping around; none while the list holds a single project. */
export function siblingProject(slug: string, step: 1 | -1): Project | undefined {
  return siblingOf(PROJECTS, slug, step);
}

/** Industries that have at least one case study — the work filter shows only these. */
export const ACTIVE_INDUSTRIES: Industry[] = activeIndustries(PROJECTS);

/** A valid filter value: a known industry that currently has case studies. */
export function isIndustry(value: string | null): value is Industry {
  return isActiveIndustry(value, ACTIVE_INDUSTRIES);
}
