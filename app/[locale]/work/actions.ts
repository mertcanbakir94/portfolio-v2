"use server";

import { headers } from "next/headers";
import { attemptLimiter, type AttemptLimiter } from "@/lib/cms/auth/attempts";
import { strictest } from "@/lib/cms/auth/rate-limit";
import { PROJECT_PASSWORD_MAX } from "@/lib/cms/schema";
import { verifyProjectPassword } from "@/lib/cms/services/access";
import { getStore } from "@/lib/cms/store";
import { getGatedContent, projectIdOf } from "@/lib/site-content/server";
import { grantWorkAccess, hasWorkAccess, readGrants } from "@/lib/site-content/work-access";
import type { Project } from "@/lib/work-types";
import { isBot } from "@/lib/bot-check";

/* Server side of the case-study locks on the public site. Visitors are anonymous, so the
   actions treat their input as untrusted and never reveal anything about a locked project. */

const WINDOW_MS = 15 * 60 * 1000;
/** Wrong passwords allowed per visitor address and project. */
const MAX_ATTEMPTS_PER_CLIENT = 5;
/** Wrong passwords allowed per project from anywhere: holds even when the address is forged. */
const MAX_ATTEMPTS_PER_PROJECT = 40;
const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const MAX_SLUG_LENGTH = 80;

// Shared by every server instance in production (see attempts.ts); created on first use.
let limiters: { client: AttemptLimiter; project: AttemptLimiter } | null = null;
function unlockLimiters() {
  limiters ??= {
    client: attemptLimiter("unlock-client", MAX_ATTEMPTS_PER_CLIENT, WINDOW_MS),
    project: attemptLimiter("unlock-project", MAX_ATTEMPTS_PER_PROJECT, WINDOW_MS),
  };
  return limiters;
}

function lockOf(locks: Record<string, string>, slug: string): string | undefined {
  return Object.hasOwn(locks, slug) ? locks[slug] : undefined;
}

export type UnlockResult = { ok: true } | { ok: false; reason: "wrong" | "rateLimited" | "unavailable"; retryAfterMinutes?: number };

function isSlug(value: unknown): value is string {
  return typeof value === "string" && value.length <= MAX_SLUG_LENGTH && SLUG_PATTERN.test(value);
}

async function clientAddress(): Promise<string> {
  const requestHeaders = await headers();
  return requestHeaders.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
}

/** Check a visitor's password for a locked case study; on success remember the unlock in a cookie. */
export async function unlockProjectAction(slug: unknown, password: unknown): Promise<UnlockResult> {
  if (!isSlug(slug) || typeof password !== "string" || password.length === 0 || password.length > PROJECT_PASSWORD_MAX) {
    return { ok: false, reason: "wrong" };
  }
  // Recognised bots are turned away before they count, so they cannot use up a project's limit for its real visitors.
  if (await isBot()) return { ok: false, reason: "wrong" };
  const clientKey = `${await clientAddress()}|${slug}`;
  const { client, project } = unlockLimiters();
  const limit = strictest(await Promise.all([client.check(clientKey), project.check(slug)]));
  if (!limit.allowed) return { ok: false, reason: "rateLimited", retryAfterMinutes: Math.max(1, Math.ceil(limit.retryAfterMs / 60_000)) };

  try {
    const id = await projectIdOf(slug);
    const check = id ? await verifyProjectPassword(getStore(), id, password) : { ok: false as const };
    if (!check.ok) {
      await Promise.all([client.hit(clientKey), project.hit(slug)]);
      return { ok: false, reason: "wrong" };
    }
    await client.reset(clientKey);
    return (await grantWorkAccess(slug, check.fingerprint)) ? { ok: true } : { ok: false, reason: "unavailable" };
  } catch (error: unknown) {
    console.error("[site] unlock failed", error);
    return { ok: false, reason: "unavailable" };
  }
}

export type CaseStudyResult =
  | { status: "ok"; project: Project }
  | { status: "locked" }
  | { status: "notFound" };

/**
 * The full case study of a project, for the sheet on the home page. A locked project is only
 * returned to a visitor who unlocked it; everyone else gets "locked" and no content.
 */
export async function loadCaseStudyAction(slug: unknown): Promise<CaseStudyResult> {
  if (!isSlug(slug)) return { status: "notFound" };
  const content = await getGatedContent();
  const project = content.projects.find((entry) => entry.slug === slug);
  if (!project) return { status: "notFound" };
  if (!(await hasWorkAccess(slug, lockOf(content.locks, slug)))) return { status: "locked" };

  return { status: "ok", project };
}

/**
 * Slugs of the locked case studies this visitor has already unlocked with the current password.
 * The grant is in an http-only cookie, so the page asks once after it loads and clears those cards' overlays.
 * Takes no input and returns slugs only; an empty list when the grants cannot be read.
 */
export async function unlockedProjectsAction(): Promise<string[]> {
  try {
    const [content, grants] = await Promise.all([getGatedContent(), readGrants()]);
    return Object.entries(content.locks)
      .filter(([slug, mark]) => grants[slug] === mark)
      .map(([slug]) => slug);
  } catch (error: unknown) {
    console.error("[site] could not read the visitor's unlocked case studies", error);
    return [];
  }
}
