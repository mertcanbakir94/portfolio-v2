/* Pure helpers for the case-study locks on the client. No React, no content. */
import type { UnlockResult } from "@/app/[locale]/work/actions";
import type { Dict } from "@/lib/i18n/dictionary";

/**
 * What this visit has learned about the locks: slug → true (locked) or false (unlocked).
 * A slug that is not listed is as its card says.
 */
export type LockOverrides = Readonly<Record<string, boolean>>;

interface Lockable {
  slug: string;
  locked: boolean;
}

/** Whether the visitor still has to enter the password for this card. */
export function effectiveLock(card: Lockable, overrides: LockOverrides): boolean {
  return Object.hasOwn(overrides, card.slug) ? overrides[card.slug] : card.locked;
}

/** The card with the visitor's own state laid over its lock, as a new object. */
export function withEffectiveLock<T extends Lockable>(card: T, overrides: LockOverrides): T {
  return { ...card, locked: effectiveLock(card, overrides) };
}

/** The slugs the server reported as unlocked, laid under what this visit already knows. */
export function withUnlocked(overrides: LockOverrides, slugs: readonly string[]): LockOverrides {
  return { ...Object.fromEntries(slugs.map((slug) => [slug, false])), ...overrides };
}

export type UnlockFailure = Extract<UnlockResult, { ok: false }>;

/** The sentence shown under the password field for a failed unlock. */
export function unlockFailureMessage(errors: Dict["lock"]["errors"], failure: UnlockFailure): string {
  if (failure.reason === "rateLimited") return errors.rateLimited(Math.max(1, failure.retryAfterMinutes ?? 1));
  if (failure.reason === "unavailable") return errors.unavailable;
  return errors.wrong;
}
