/* ============================================================
   A visitor's unlocked case studies. After the right password a
   signed, http-only cookie records the project and the mark of
   the password it was unlocked with; changing the password in
   the panel makes the grant worthless.
   ============================================================ */
import "server-only";
import { cookies } from "next/headers";
import { signPayload, verifyPayload } from "@/lib/cms/auth/session-token";
import { httpsOnly } from "@/lib/https-only";

export const WORK_ACCESS_COOKIE = "work_access";

/** How long an unlock lasts. */
const GRANT_SECONDS = 60 * 60 * 24 * 30;
/** A visitor will not unlock more case studies than this; keeps the cookie small. */
const MAX_GRANTS = 24;

interface GrantPayload {
  /** Project slug → mark of the password it was unlocked with. */
  g: Record<string, string>;
  /** Expiry, seconds since the epoch. */
  exp: number;
}

function secret(): string | null {
  const value = process.env.PANEL_SESSION_SECRET;
  return value && value.length >= 32 ? value : null;
}

function nowSeconds(): number {
  return Math.floor(Date.now() / 1000);
}

function isGrantPayload(value: unknown): value is GrantPayload {
  if (typeof value !== "object" || value === null) return false;
  const candidate = value as Record<string, unknown>;
  if (typeof candidate.exp !== "number" || typeof candidate.g !== "object" || candidate.g === null) return false;
  return Object.values(candidate.g).every((mark) => typeof mark === "string");
}

/** The visitor's grants: slug → password mark. Empty when there is no valid cookie. */
export async function readGrants(): Promise<Record<string, string>> {
  const key = secret();
  if (!key) return {};
  const jar = await cookies();
  const payload = verifyPayload(jar.get(WORK_ACCESS_COOKIE)?.value, key, "work-access");
  if (!isGrantPayload(payload) || payload.exp <= nowSeconds()) return {};
  return payload.g;
}

/** Whether the visitor may read a project: it has no lock (`mark` undefined), or they unlocked it with the current password. */
export async function hasWorkAccess(slug: string, mark: string | undefined): Promise<boolean> {
  if (mark === undefined) return true;
  const grants = await readGrants();
  return grants[slug] === mark;
}

/** Remember that the visitor unlocked a project. Returns false when grants cannot be issued (no signing secret). */
export async function grantWorkAccess(slug: string, mark: string): Promise<boolean> {
  const key = secret();
  if (!key) return false;
  const current = await readGrants();
  const entries = Object.entries({ ...current, [slug]: mark }).slice(-MAX_GRANTS);
  const payload: GrantPayload = { g: Object.fromEntries(entries), exp: nowSeconds() + GRANT_SECONDS };
  const jar = await cookies();
  jar.set(WORK_ACCESS_COOKIE, signPayload(payload, key, "work-access"), {
    httpOnly: true,
    sameSite: "lax",
    secure: httpsOnly(),
    path: "/",
    maxAge: GRANT_SECONDS,
  });
  return true;
}
