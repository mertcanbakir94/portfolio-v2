/* ============================================================
   Failed password attempts, for the panel sign-in and the
   case-study unlocks. In production the count lives in Supabase
   (cms_attempt in supabase/migrations/0002_attempts.sql), so every
   server instance sees the same number; locally it is kept in
   memory. Keys are hashed before they leave the server.
   If the database cannot be reached, counting falls back to this
   instance's memory rather than turning the limit off.
   ============================================================ */
import { createHash } from "node:crypto";
import { supabaseConfig, type SupabaseConfig } from "@/lib/cms/env";
import { RateLimiter, type RateLimitDecision } from "./rate-limit";

export interface AttemptLimiter {
  check(key: string): Promise<RateLimitDecision>;
  hit(key: string): Promise<void>;
  reset(key: string): Promise<void>;
}

type Action = "check" | "hit" | "reset";

export class MemoryAttempts implements AttemptLimiter {
  private readonly limiter: RateLimiter;

  constructor(
    readonly bucket: string,
    maxAttempts: number,
    windowMs: number,
  ) {
    this.limiter = new RateLimiter(maxAttempts, windowMs);
  }

  async check(key: string): Promise<RateLimitDecision> {
    return this.limiter.check(key);
  }

  async hit(key: string): Promise<void> {
    this.limiter.hit(key);
  }

  async reset(key: string): Promise<void> {
    this.limiter.reset(key);
  }
}

export class SupabaseAttempts implements AttemptLimiter {
  private readonly fallback: MemoryAttempts;

  constructor(
    private readonly config: SupabaseConfig,
    private readonly bucket: string,
    private readonly maxAttempts: number,
    private readonly windowMs: number,
    private readonly fetcher: typeof fetch = fetch,
  ) {
    this.fallback = new MemoryAttempts(bucket, maxAttempts, windowMs);
  }

  /** Milliseconds until the next attempt is allowed (0 = allowed). Throws when the database fails. */
  private async call(action: Action, key: string): Promise<number> {
    const response = await this.fetcher(`${this.config.url}/rest/v1/rpc/cms_attempt`, {
      method: "POST",
      headers: { apikey: this.config.key, "Content-Type": "application/json" },
      body: JSON.stringify({
        p_token: this.config.serverToken,
        p_action: action,
        p_bucket: this.bucket,
        p_key_hash: createHash("sha256").update(key).digest("hex"),
        p_max: this.maxAttempts,
        p_window_seconds: Math.ceil(this.windowMs / 1000),
      }),
      cache: "no-store",
    });
    const text = await response.text();
    if (!response.ok) throw new Error(`cms_attempt ${action} failed (${response.status}): ${text.slice(0, 200)}`);
    const waitMs = Number(text);
    if (!Number.isFinite(waitMs) || waitMs < 0) throw new Error(`cms_attempt ${action} returned ${text.slice(0, 40)}`);
    return waitMs;
  }

  async check(key: string): Promise<RateLimitDecision> {
    try {
      const waitMs = await this.call("check", key);
      if (waitMs > 0) return { allowed: false, retryAfterMs: waitMs };
      // This instance may have counted failures while the database was away.
      return this.fallback.check(key);
    } catch (error: unknown) {
      console.error(`[auth] attempt check failed for ${this.bucket}; counting in memory`, error);
      return this.fallback.check(key);
    }
  }

  async hit(key: string): Promise<void> {
    try {
      await this.call("hit", key);
    } catch (error: unknown) {
      console.error(`[auth] could not record an attempt for ${this.bucket}; counting in memory`, error);
      await this.fallback.hit(key);
    }
  }

  async reset(key: string): Promise<void> {
    await this.fallback.reset(key);
    try {
      await this.call("reset", key);
    } catch (error: unknown) {
      console.error(`[auth] could not reset attempts for ${this.bucket}`, error);
    }
  }
}

/** A limiter shared by all server instances in production (Supabase), in memory otherwise. */
export function attemptLimiter(bucket: string, maxAttempts: number, windowMs: number): AttemptLimiter {
  const config = supabaseConfig();
  return config ? new SupabaseAttempts(config, bucket, maxAttempts, windowMs) : new MemoryAttempts(bucket, maxAttempts, windowMs);
}
