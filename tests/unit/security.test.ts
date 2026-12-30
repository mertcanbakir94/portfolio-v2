import { describe, expect, it, vi } from "vitest";
import { isBot } from "@/lib/bot-check";
import { signDevice, signPayload, signSession, verifyDevice, verifySession } from "@/lib/cms/auth/session-token";
import { supabaseConfig } from "@/lib/cms/env";

const SECRET = "s".repeat(40);

describe("trusted-device token", () => {
  it("round-trips and expires", () => {
    const token = signDevice({ sub: "owner@example.com", ver: "abc", exp: 200 }, SECRET);
    expect(verifyDevice(token, SECRET, 100)).toEqual({ sub: "owner@example.com", ver: "abc", exp: 200 });
    expect(verifyDevice(token, SECRET, 200)).toBeNull();
    expect(verifyDevice(token, "x".repeat(40), 100)).toBeNull();
  });

  it("is never accepted as a session, and a session or a visitor grant is never accepted as a device", () => {
    const device = signDevice({ sub: "owner@example.com", ver: "abc", exp: 200 }, SECRET);
    expect(verifySession(device, SECRET, 100)).toBeNull();
    const session = signSession({ sub: "owner@example.com", ver: "abc", exp: 200 }, SECRET);
    expect(verifyDevice(session, SECRET, 100)).toBeNull();
    const grant = signPayload({ sub: "owner@example.com", ver: "abc", exp: 200 }, SECRET, "work-access");
    expect(verifyDevice(grant, SECRET, 100)).toBeNull();
  });

  it("rejects a malformed payload", () => {
    expect(verifyDevice(signPayload({ sub: 1, ver: "a", exp: 200 }, SECRET, "panel-device"), SECRET, 100)).toBeNull();
    expect(verifyDevice(undefined, SECRET, 100)).toBeNull();
  });
});

describe("isBot", () => {
  const verdict = (bot: boolean) => vi.fn(async () => ({ isBot: bot, isHuman: !bot, isVerifiedBot: false, bypassed: false }));

  it("asks BotID only on Vercel", async () => {
    const check = verdict(true);
    expect(await isBot({}, check as never)).toBe(false);
    expect(check).not.toHaveBeenCalled();
    expect(await isBot({ VERCEL: "1" }, check as never)).toBe(true);
    expect(await isBot({ VERCEL: "1" }, verdict(false) as never)).toBe(false);
  });

  it("treats a failing check as a person", async () => {
    const failing = vi.fn(async () => {
      throw new Error("down");
    });
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(await isBot({ VERCEL: "1" }, failing as never)).toBe(false);
    log.mockRestore();
  });
});

describe("supabaseConfig key", () => {
  const base = { SUPABASE_URL: "https://x.supabase.co", SUPABASE_PUBLISHABLE_KEY: "sb_publishable_x", CMS_SERVER_TOKEN: "t".repeat(40) };

  it("prefers the secret key when it is set", () => {
    expect(supabaseConfig({ ...base, SUPABASE_SECRET_KEY: "sb_secret_y" })?.key).toBe("sb_secret_y");
    expect(supabaseConfig(base)?.key).toBe("sb_publishable_x");
    expect(supabaseConfig({ ...base, SUPABASE_SECRET_KEY: "  " })?.key).toBe("sb_publishable_x");
  });

  it("works with the secret key alone", () => {
    const { SUPABASE_PUBLISHABLE_KEY: _unused, ...rest } = base;
    expect(supabaseConfig({ ...rest, SUPABASE_SECRET_KEY: "sb_secret_y" })?.key).toBe("sb_secret_y");
  });
});
