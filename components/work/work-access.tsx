"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { unlockedProjectsAction } from "@/app/[locale]/work/actions";
import { useSiteContent } from "@/components/providers/site-content";
import { effectiveLock, withEffectiveLock, withUnlocked, type LockOverrides } from "@/components/work/lock-state";

interface Lockable {
  slug: string;
  locked: boolean;
}

interface WorkAccess {
  /** False until the server has said which locked case studies this visitor already unlocked. */
  isKnown: boolean;
  /** Whether the visitor still has to enter the password for this card. */
  isLocked: (card: Lockable) => boolean;
  /** The card with the visitor's own state laid over its lock. */
  resolve: <T extends Lockable>(card: T) => T;
  /** Call right after a successful unlock: the card looks normal again. */
  markUnlocked: (slug: string) => void;
  /** Call when the server refuses a case study the page thought was open (password changed, unlock expired). */
  markLocked: (slug: string) => void;
}

const WorkAccessContext = createContext<WorkAccess | null>(null);

export function useWorkAccess(): WorkAccess {
  const value = useContext(WorkAccessContext);
  if (!value) throw new Error("useWorkAccess must be used inside <ProjectSheetProvider>");
  return value;
}

/**
 * Knows which locked case studies the visitor has unlocked. The unlock itself lives in an
 * http-only cookie the page cannot read, so the server is asked once after the page loads.
 * Until it answers, locked cards stay locked.
 */
export function WorkAccessProvider({ children }: { children: ReactNode }) {
  const { cards } = useSiteContent();
  const hasLocks = cards.some((card) => card.locked);
  const [overrides, setOverrides] = useState<LockOverrides>({});
  const [hasAnswer, setHasAnswer] = useState(false);

  useEffect(() => {
    if (!hasLocks) return; // nothing to ask about
    let isCancelled = false;
    unlockedProjectsAction()
      .then((slugs) => {
        if (isCancelled || !Array.isArray(slugs)) return;
        const known = slugs.filter((slug): slug is string => typeof slug === "string");
        setOverrides((current) => withUnlocked(current, known));
      })
      // The request did not get through: the cards stay locked, and the password still opens them.
      .catch(() => undefined)
      .finally(() => {
        if (!isCancelled) setHasAnswer(true);
      });
    return () => {
      isCancelled = true;
    };
  }, [hasLocks]);

  const markUnlocked = useCallback((slug: string) => setOverrides((current) => ({ ...current, [slug]: false })), []);
  const markLocked = useCallback((slug: string) => setOverrides((current) => ({ ...current, [slug]: true })), []);

  const value = useMemo<WorkAccess>(
    () => ({
      isKnown: hasAnswer || !hasLocks,
      isLocked: (card) => effectiveLock(card, overrides),
      resolve: (card) => withEffectiveLock(card, overrides),
      markUnlocked,
      markLocked,
    }),
    [hasAnswer, hasLocks, overrides, markUnlocked, markLocked],
  );

  return <WorkAccessContext.Provider value={value}>{children}</WorkAccessContext.Provider>;
}
