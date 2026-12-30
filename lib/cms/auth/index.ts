/* ============================================================
   Panel sign-in. One owner account.
   The account comes from the environment (npm run panel:setup
   locally, the same variables on Vercel), with a signed, http-only
   session cookie.
   Every page (through cms()) and every server action checks the
   session here; proxy.ts does not guard anything on its own.
   ============================================================ */
import "server-only";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { httpsOnly } from "@/lib/https-only";
import { localAuthConfig, type LocalAuthConfig } from "@/lib/cms/env";
import { panelPath } from "@/lib/cms/paths";
import { CmsError } from "@/lib/cms/result";
import { passwordFingerprint, verifyPassword } from "./password";
import { getStore } from "@/lib/cms/store";
import { attemptLimiter, type AttemptLimiter } from "./attempts";
import { strictest } from "./rate-limit";
import { signDevice, signSession, verifyDevice, verifySession } from "./session-token";

/**
 * "__Host-" (production over https): the browser only keeps it if it is Secure, has Path=/ and no Domain,
 * so no other subdomain can set or overwrite it. Plain name wherever there is no https (lib/https-only.ts).
 */
export const SESSION_COOKIE = httpsOnly() ? "__Host-panel_session" : "panel_session";
/** Marks a browser the owner signed in from before (see signDevice); same naming rules as the session cookie. */
export const DEVICE_COOKIE = httpsOnly() ? "__Host-panel_device" : "panel_device";

const SHORT_SESSION_SECONDS = 60 * 60 * 12;
const REMEMBERED_SESSION_SECONDS = 60 * 60 * 24 * 7;
const TRUSTED_DEVICE_SECONDS = 60 * 60 * 24 * 180;
/** Singleton holding the sign-out generation; sessions from an earlier one are no longer valid. */
const SESSION_STATE_ID = "session";
const WINDOW_MS = 15 * 60 * 1000;
/** Failed attempts allowed per address + email. */
const MAX_ATTEMPTS_PER_CLIENT = 5;
/**
 * Failed attempts allowed per email from anywhere, against guessing spread over many addresses.
 * A browser the owner signed in from before is not held by it (see DEVICE_COOKIE), so this limit
 * cannot be used to lock the owner out.
 */
const MAX_ATTEMPTS_PER_EMAIL = 20;
/**
 * Failed attempts allowed per address, whatever email is typed: without it a new email for each
 * try would start a fresh count every time, and every try costs a full password hash.
 */
const MAX_ATTEMPTS_PER_ADDRESS = 30;

// Shared by every server instance in production (see attempts.ts); created on first use.
let limiters: { client: AttemptLimiter; email: AttemptLimiter; address: AttemptLimiter } | null = null;
function loginLimiters() {
  limiters ??= {
    client: attemptLimiter("login-client", MAX_ATTEMPTS_PER_CLIENT, WINDOW_MS),
    email: attemptLimiter("login-email", MAX_ATTEMPTS_PER_EMAIL, WINDOW_MS),
    address: attemptLimiter("login-address", MAX_ATTEMPTS_PER_ADDRESS, WINDOW_MS),
  };
  return limiters;
}

interface SessionState {
  epoch: number;
}

function sessionCookieOptions() {
  return { httpOnly: true, sameSite: "lax" as const, secure: httpsOnly(), path: "/" };
}

/** The current sign-out generation (0 before the first sign-out). */
async function sessionEpoch(): Promise<number> {
  const doc = await getStore().get<SessionState>("singletons", SESSION_STATE_ID);
  const epoch = doc?.data.epoch;
  return typeof epoch === "number" && Number.isInteger(epoch) && epoch >= 0 ? epoch : 0;
}

export interface PanelSession {
  email: string;
}

export type SignInOutcome = { ok: true } | { ok: false; reason: "invalid" | "rateLimited" | "notConfigured"; retryAfterMs?: number };

function nowSeconds(): number {
  return Math.floor(Date.now() / 1000);
}

/** Whether a sign-in method is configured at all. */
export function authConfigured(): boolean {
  return localAuthConfig() !== null;
}

async function readSession(): Promise<PanelSession | null> {
  const local = localAuthConfig();
  if (!local) return null;
  const jar = await cookies();
  const payload = verifySession(jar.get(SESSION_COOKIE)?.value, local.sessionSecret, nowSeconds());
  if (!payload || payload.sub !== local.email || payload.ver !== passwordFingerprint(local.passwordHash)) return null;
  // Fails closed: if the generation cannot be read, the session is not accepted.
  if ((payload.ep ?? -1) !== (await sessionEpoch())) return null;
  return { email: payload.sub };
}

/** The signed-in owner, or null. Read once per request. */
export const getSession = cache(readSession);

/** For pages: the session, or a redirect to the sign-in screen. */
export async function requireSession(): Promise<PanelSession> {
  const session = await getSession();
  if (!session) redirect(await panelPath("/login"));
  return session;
}

/** For server actions: the session, or an "unauthorized" CmsError. */
export async function assertSession(): Promise<PanelSession> {
  const session = await getSession();
  if (!session) throw new CmsError("unauthorized");
  return session;
}

async function clientAddress(): Promise<string> {
  const requestHeaders = await headers();
  return requestHeaders.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
}

async function recordFailure(address: string, clientKey: string, email: string): Promise<SignInOutcome> {
  const { client, email: byEmail, address: byAddress } = loginLimiters();
  await Promise.all([client.hit(clientKey), byEmail.hit(email), byAddress.hit(address)]);
  return { ok: false, reason: "invalid" };
}

/** Whether this browser carries a valid trusted-device mark for `email` under the current password. */
async function isTrustedDevice(local: LocalAuthConfig, email: string): Promise<boolean> {
  const jar = await cookies();
  const device = verifyDevice(jar.get(DEVICE_COOKIE)?.value, local.sessionSecret, nowSeconds());
  return device !== null && device.sub === email && email === local.email && device.ver === passwordFingerprint(local.passwordHash);
}

export async function signIn(emailInput: string, password: string, remember: boolean): Promise<SignInOutcome> {
  const email = emailInput.trim().toLowerCase();
  const address = await clientAddress();
  const clientKey = `${address}|${email}`;
  const local = localAuthConfig();
  const { client, email: byEmail, address: byAddress } = loginLimiters();
  const trusted = local ? await isTrustedDevice(local, email) : false;
  const limit = strictest(
    await Promise.all([client.check(clientKey), byAddress.check(address), ...(trusted ? [] : [byEmail.check(email)])]),
  );
  if (!limit.allowed) return { ok: false, reason: "rateLimited", retryAfterMs: limit.retryAfterMs };

  if (!local) return { ok: false, reason: "notConfigured" };
  // Always run the hash check, so a wrong email and a wrong password take the same time.
  const passwordMatches = await verifyPassword(password, local.passwordHash);
  if (email !== local.email || !passwordMatches) return recordFailure(address, clientKey, email);
  await client.reset(clientKey);

  const lifetime = remember ? REMEMBERED_SESSION_SECONDS : SHORT_SESSION_SECONDS;
  const token = signSession(
    { sub: local.email, exp: nowSeconds() + lifetime, ver: passwordFingerprint(local.passwordHash), ep: await sessionEpoch() },
    local.sessionSecret,
  );
  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, { ...sessionCookieOptions(), ...(remember ? { maxAge: lifetime } : {}) });
  const device = signDevice({ sub: local.email, ver: passwordFingerprint(local.passwordHash), exp: nowSeconds() + TRUSTED_DEVICE_SECONDS }, local.sessionSecret);
  jar.set(DEVICE_COOKIE, device, { ...sessionCookieOptions(), maxAge: TRUSTED_DEVICE_SECONDS });
  return { ok: true };
}

/** Sign out everywhere: moves the generation on, so every session issued so far stops working. */
export async function signOut(): Promise<void> {
  // Read the session before the cookie goes: only a signed-in owner may end the other sessions.
  try {
    const session = await readSession();
    if (session) await getStore().put<SessionState>("singletons", SESSION_STATE_ID, { epoch: (await sessionEpoch()) + 1 });
  } catch (error: unknown) {
    console.error("[auth] could not end the other sessions on sign-out", error);
  }
  // Expire it with the same attributes it was set with: a "__Host-" cookie is only replaced by a Secure one.
  const jar = await cookies();
  jar.set(SESSION_COOKIE, "", { ...sessionCookieOptions(), maxAge: 0 });
}
