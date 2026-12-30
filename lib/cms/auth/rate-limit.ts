/* ============================================================
   Sliding-window attempt limiter, kept in memory (one panel user,
   one server). Used to slow down password guessing.
   ============================================================ */

export interface RateLimitDecision {
  allowed: boolean;
  /** Milliseconds until the next attempt is allowed (0 when allowed). */
  retryAfterMs: number;
}

/** Above this many keys, expired ones are swept on the next hit, so the map cannot grow without bound. */
const SWEEP_THRESHOLD = 500;

export class RateLimiter {
  private readonly attempts = new Map<string, number[]>();

  constructor(
    private readonly maxAttempts: number,
    private readonly windowMs: number,
    private readonly now: () => number = Date.now,
  ) {}

  private recent(key: string): number[] {
    const cutoff = this.now() - this.windowMs;
    return (this.attempts.get(key) ?? []).filter((at) => at > cutoff);
  }

  /** Number of keys currently tracked. */
  get size(): number {
    return this.attempts.size;
  }

  /** Whether another attempt may be made, without recording one. */
  check(key: string): RateLimitDecision {
    const recent = this.recent(key);
    if (recent.length < this.maxAttempts) return { allowed: true, retryAfterMs: 0 };
    return { allowed: false, retryAfterMs: Math.max(0, recent[0] + this.windowMs - this.now()) };
  }

  /** Record a failed attempt. */
  hit(key: string): void {
    if (this.attempts.size >= SWEEP_THRESHOLD) this.sweep();
    this.attempts.set(key, [...this.recent(key), this.now()]);
  }

  /** Forget a key's attempts (after a successful sign-in). */
  reset(key: string): void {
    this.attempts.delete(key);
  }

  /** Drop keys whose attempts have all left the window. */
  sweep(): void {
    for (const key of [...this.attempts.keys()]) {
      if (this.recent(key).length === 0) this.attempts.delete(key);
    }
  }
}

/** The stricter of several decisions: blocked if any is blocked, waiting for the longest one. */
export function strictest(decisions: readonly RateLimitDecision[]): RateLimitDecision {
  const blocked = decisions.filter((decision) => !decision.allowed);
  if (blocked.length === 0) return { allowed: true, retryAfterMs: 0 };
  return { allowed: false, retryAfterMs: Math.max(...blocked.map((decision) => decision.retryAfterMs)) };
}
