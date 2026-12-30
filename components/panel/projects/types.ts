/* Prop shapes shared by the project screens. Types only, so nothing from the schema reaches the client bundle. */
import type { SectionType } from "@/lib/case-study/types";
import type { Localized, ProjectRecord, SectionRecord } from "@/lib/cms/schema";

export type ProjectIndustry = ProjectRecord["industry"];
export type ProjectCover = ProjectRecord["cover"];
export type SectionTone = NonNullable<SectionRecord["tone"]>;

export interface IndustryOption {
  id: ProjectIndustry;
  label: Localized;
}

export interface SectionTypeOption {
  type: SectionType;
  title: Localized;
}

/** A file the editor can pick: one of the project's entries on the Media page. */
export interface MediaOption {
  id: string;
  name: string;
  url: string;
  mime: string;
  size: number;
  width?: number;
  height?: number;
}

/**
 * A project's password lock as the panel shows it: that it exists and when it last changed.
 * Never the password, its hash or the mark derived from it.
 */
export interface ProjectLockState {
  updatedAt: string;
}

/** Shortest and longest password a case study accepts. */
export interface PasswordLimits {
  min: number;
  max: number;
}

/** Values the server reads from the schema and hands to the editor. */
export interface EditorOptions {
  limits: { sectionLead: number; altText: number; seoTitle: number; seoDescription: number };
  password: PasswordLimits;
  tones: SectionTone[];
  industries: IndustryOption[];
  sectionTypes: SectionTypeOption[];
}

/** The message for a field path such as "title.en", or undefined when the field is fine. */
export type FieldErrorLookup = (path: string) => string | undefined;
