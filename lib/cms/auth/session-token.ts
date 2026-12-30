/* ============================================================
   Signed session token for local sign-in: base64url(payload).hmac
   ============================================================ */
import { createHmac, timingSafeEqual } from "node:crypto";

export interface SessionPayload {
  /** Signed-in email. */
  sub: string;
  /** Expiry, seconds since the epoch. */
  exp: number;
  /** Mark of the password the session was issued under (see passwordFingerprint). */
  ver?: string;
  /** Sign-out generation the session was issued in; signing out moves it on, which ends every earlier session. */
  ep?: number;
}

/**
 * What a token is for. The purpose is part of what is signed, so a token made for one cookie
 * (e.g. a visitor's case-study unlocks) can never pass as another (the panel session).
 */
export type TokenPurpose = "panel-session" | "work-access" | "panel-device";

const SESSION_PURPOSE: TokenPurpose = "panel-session";

function signature(body: string, secret: string, purpose: TokenPurpose): Buffer {
  return createHmac("sha256", secret).update(`${purpose}.${body}`).digest();
}

/** Sign any JSON value for one purpose: base64url(json).hmac */
export function signPayload(payload: unknown, secret: string, purpose: TokenPurpose): string {
  const body = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  return `${body}.${signature(body, secret, purpose).toString("base64url")}`;
}

/** The JSON value of a token signed with `secret` for `purpose`, or null when it is malformed, tampered with or meant for something else. */
export function verifyPayload(token: string | undefined, secret: string, purpose: TokenPurpose): unknown {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [body, mac] = parts;
  const expected = signature(body, secret, purpose);
  const given = Buffer.from(mac, "base64url");
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;
  try {
    return JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as unknown;
  } catch {
    return null;
  }
}

export function signSession(payload: SessionPayload, secret: string): string {
  return signPayload(payload, secret, SESSION_PURPOSE);
}

function isPayload(value: unknown): value is SessionPayload {
  if (typeof value !== "object" || value === null) return false;
  const candidate = value as Record<string, unknown>;
  const hasValidMark = candidate.ver === undefined || typeof candidate.ver === "string";
  const hasValidEpoch = candidate.ep === undefined || (typeof candidate.ep === "number" && Number.isInteger(candidate.ep));
  return typeof candidate.sub === "string" && candidate.sub.length > 0 && typeof candidate.exp === "number" && Number.isFinite(candidate.exp) && hasValidMark && hasValidEpoch;
}

/** The payload of a token that is well formed, signed with `secret` and not expired; otherwise null. */
export function verifySession(token: string | undefined, secret: string, nowSeconds: number): SessionPayload | null {
  const payload = verifyPayload(token, secret, SESSION_PURPOSE);
  if (!isPayload(payload) || payload.exp <= nowSeconds) return null;
  return payload;
}

/**
 * A browser the owner has signed in from before. It lets that browser past the per-email
 * sign-in limit, so someone who types the owner's address with wrong passwords cannot lock
 * the owner out. Carries the password mark: a new password retires every trusted browser.
 */
export interface DevicePayload {
  sub: string;
  ver: string;
  exp: number;
}

export function signDevice(payload: DevicePayload, secret: string): string {
  return signPayload(payload, secret, "panel-device");
}

export function verifyDevice(token: string | undefined, secret: string, nowSeconds: number): DevicePayload | null {
  const value = verifyPayload(token, secret, "panel-device");
  if (typeof value !== "object" || value === null) return null;
  const candidate = value as Record<string, unknown>;
  if (typeof candidate.sub !== "string" || typeof candidate.ver !== "string" || typeof candidate.exp !== "number") return null;
  if (!Number.isFinite(candidate.exp) || candidate.exp <= nowSeconds) return null;
  return { sub: candidate.sub, ver: candidate.ver, exp: candidate.exp };
}
