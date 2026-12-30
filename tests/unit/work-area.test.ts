import { describe, expect, test } from "vitest";
import { getDict } from "@/lib/i18n/dictionary";
import type { ProjectCard } from "@/lib/site-content/types";
import { activeIndustries, coverImages, coverShowsTitle, findBySlug, isActiveIndustry, positionOf, neighbourOf, siblingOf, type Industry } from "@/lib/work-types";
import { effectiveLock, unlockFailureMessage, withEffectiveLock, withUnlocked } from "@/components/work/lock-state";

function card(slug: string, industry: Industry, locked = false): ProjectCard {
  return {
    slug,
    title: { en: slug, tr: slug },
    company: "Example Co",
    summary: { en: "Summary", tr: "Özet" },
    platforms: { en: ["Web"], tr: ["Web"] },
    live: false,
    industry,
    cover: { field: "#0a0a0a", ink: "#ffffff", motif: "orbit" },
    locked,
  };
}

const CARDS: ProjectCard[] = [card("alpha", "saas"), card("beta", "healthcare", true), card("gamma", "saas"), card("delta", "education")];

describe("activeIndustries", () => {
  test("lists only industries that have a card, in the fixed industry order", () => {
    expect(activeIndustries(CARDS)).toEqual(["healthcare", "saas", "education"]);
  });

  test("returns an empty list when there are no cards", () => {
    expect(activeIndustries([])).toEqual([]);
  });
});

describe("isActiveIndustry", () => {
  const industries = activeIndustries(CARDS);

  test("accepts an industry that has cards", () => {
    expect(isActiveIndustry("saas", industries)).toBe(true);
  });

  test("rejects a known industry without cards, unknown text and a missing value", () => {
    expect(isActiveIndustry("logistics", industries)).toBe(false);
    expect(isActiveIndustry("<script>", industries)).toBe(false);
    expect(isActiveIndustry(null, industries)).toBe(false);
  });
});

describe("findBySlug and positionOf", () => {
  test("finds a card by its slug", () => {
    expect(findBySlug(CARDS, "gamma")?.slug).toBe("gamma");
  });

  test("returns undefined for an unknown or missing slug", () => {
    expect(findBySlug(CARDS, "nope")).toBeUndefined();
    expect(findBySlug(CARDS, null)).toBeUndefined();
    expect(findBySlug(CARDS, "")).toBeUndefined();
  });

  test("gives the position from zero, and -1 for an unknown slug", () => {
    expect(positionOf(CARDS, "alpha")).toBe(0);
    expect(positionOf(CARDS, "delta")).toBe(3);
    expect(positionOf(CARDS, "nope")).toBe(-1);
  });
});

describe("siblingOf", () => {
  test("returns the next and the previous card", () => {
    expect(siblingOf(CARDS, "beta", 1)?.slug).toBe("gamma");
    expect(siblingOf(CARDS, "beta", -1)?.slug).toBe("alpha");
  });

  test("wraps around at both ends of the list", () => {
    expect(siblingOf(CARDS, "delta", 1)?.slug).toBe("alpha");
    expect(siblingOf(CARDS, "alpha", -1)?.slug).toBe("delta");
  });

  test("returns nothing while the list holds a single card", () => {
    expect(siblingOf([CARDS[0]], "alpha", 1)).toBeUndefined();
  });

  test("returns nothing for a slug that is not in the list", () => {
    expect(siblingOf(CARDS, "nope", 1)).toBeUndefined();
  });
});

describe("neighbourOf", () => {
  test("gives the entry before and after a middle one", () => {
    expect(neighbourOf(CARDS, "beta", -1)?.slug).toBe("alpha");
    expect(neighbourOf(CARDS, "beta", 1)?.slug).toBe("gamma");
  });

  test("stops at either end of the list instead of wrapping around", () => {
    expect(neighbourOf(CARDS, "alpha", -1)).toBeUndefined();
    expect(neighbourOf(CARDS, "delta", 1)).toBeUndefined();
  });

  test("gives nothing for an unknown slug or a single entry", () => {
    expect(neighbourOf(CARDS, "nope", 1)).toBeUndefined();
    expect(neighbourOf(CARDS.slice(0, 1), "alpha", 1)).toBeUndefined();
  });
});

describe("effectiveLock", () => {
  test("follows the card when the visitor's state says nothing about it", () => {
    expect(effectiveLock(CARDS[1], {})).toBe(true);
    expect(effectiveLock(CARDS[0], {})).toBe(false);
  });

  test("an unlock in this visit opens a locked card", () => {
    expect(effectiveLock(CARDS[1], { beta: false })).toBe(false);
  });

  test("a lock reported by the server closes a card that looked open", () => {
    expect(effectiveLock(CARDS[0], { alpha: true })).toBe(true);
  });

  test("withEffectiveLock returns a new card and leaves the original as it was", () => {
    const opened = withEffectiveLock(CARDS[1], { beta: false });
    expect(opened.locked).toBe(false);
    expect(opened).not.toBe(CARDS[1]);
    expect(CARDS[1].locked).toBe(true);
  });
});

describe("withUnlocked", () => {
  test("opens the cards the server reports as unlocked", () => {
    const overrides = withUnlocked({}, ["beta"]);
    expect(effectiveLock(CARDS[1], overrides)).toBe(false);
  });

  test("does not undo what this visit already learned", () => {
    // the server refused beta a moment ago: an older answer must not reopen it
    expect(withUnlocked({ beta: true }, ["beta"])).toEqual({ beta: true });
  });

  test("a slug named like an object property is treated as any other", () => {
    const odd = card("constructor", "saas", true);
    expect(effectiveLock(odd, {})).toBe(true);
    expect(effectiveLock(odd, withUnlocked({}, ["constructor"]))).toBe(false);
  });
});

describe("unlockFailureMessage", () => {
  const errors = getDict("tr").lock.errors;

  test("a wrong password", () => {
    expect(unlockFailureMessage(errors, { ok: false, reason: "wrong" })).toBe("Şifre yanlış. Yeniden deneyin.");
  });

  test("too many attempts, with the minutes to wait", () => {
    expect(unlockFailureMessage(errors, { ok: false, reason: "rateLimited", retryAfterMinutes: 12 })).toBe("Çok fazla deneme yapıldı. 12 dakika sonra yeniden deneyin.");
  });

  test("too many attempts without a wait time says one minute", () => {
    expect(unlockFailureMessage(errors, { ok: false, reason: "rateLimited" })).toBe("Çok fazla deneme yapıldı. 1 dakika sonra yeniden deneyin.");
  });

  test("the lock cannot be checked right now", () => {
    expect(unlockFailureMessage(errors, { ok: false, reason: "unavailable" })).toBe("Şu an kilit açılamıyor. Biraz sonra yeniden deneyin.");
  });
});

describe("coverImages", () => {
  test("a cover without an image has none: it is drawn in code", () => {
    expect(coverImages({ field: "#000000", ink: "#ffffff", motif: "orbit" }, true)).toEqual({});
  });

  test("a standard card uses the 4:3 image and ignores the wide one", () => {
    expect(coverImages({ field: "#000000", ink: "#ffffff", motif: "orbit", src: "/a.webp", wideSrc: "/a-wide.webp" }, false)).toEqual({ standard: "/a.webp" });
  });

  test("the featured card uses the wide image from the md breakpoint and the 4:3 one below it", () => {
    expect(coverImages({ field: "#000000", ink: "#ffffff", motif: "orbit", src: "/a.webp", wideSrc: "/a-wide.webp" }, true)).toEqual({ standard: "/a.webp", wide: "/a-wide.webp" });
  });

  test("the featured card falls back to the 4:3 image when no wide one is set", () => {
    expect(coverImages({ field: "#000000", ink: "#ffffff", motif: "orbit", src: "/a.webp" }, true)).toEqual({ standard: "/a.webp" });
  });

  test("the featured card with only a wide image shows it at every width", () => {
    expect(coverImages({ field: "#000000", ink: "#ffffff", motif: "orbit", wideSrc: "/a-wide.webp" }, true)).toEqual({ standard: "/a-wide.webp" });
  });

  test("a wide image alone does not reach a standard card", () => {
    expect(coverImages({ field: "#000000", ink: "#ffffff", motif: "orbit", wideSrc: "/a-wide.webp" }, false)).toEqual({});
  });
});

describe("coverShowsTitle", () => {
  const drawn = { field: "#000000", ink: "#ffffff", motif: "orbit" } as const;
  const image = { ...drawn, src: "/a.webp", wideSrc: "/a-wide.webp" };

  test("a cover drawn in code shows the project's name", () => {
    expect(coverShowsTitle(drawn, false)).toBe(true);
    expect(coverShowsTitle(drawn, true)).toBe(true);
  });

  test("an image cover does not, unless the image is marked as carrying the name", () => {
    expect(coverShowsTitle(image, false)).toBe(false);
    expect(coverShowsTitle(image, true)).toBe(false);
    expect(coverShowsTitle({ ...image, titled: false }, false)).toBe(false);
  });

  test("a titled image cover shows the name on the standard and on the featured card", () => {
    expect(coverShowsTitle({ ...image, titled: true }, false)).toBe(true);
    expect(coverShowsTitle({ ...image, titled: true }, true)).toBe(true);
  });

  test("a standard card that falls back to the drawn cover shows the name, titled or not", () => {
    // only a wide image is set: the standard card has no image, so its cover is drawn in code
    expect(coverShowsTitle({ ...drawn, wideSrc: "/a-wide.webp" }, false)).toBe(true);
  });
});

describe("lock strings", () => {
  test("the Turkish cursor tag for a locked card reads exactly \"Kilidi aç\"", () => {
    expect(getDict("tr").lock.unlock).toBe("Kilidi aç");
    expect(getDict("en").lock.unlock).toBe("Unlock");
  });

  test("the rate-limit message carries the minutes in both languages", () => {
    expect(getDict("tr").lock.errors.rateLimited(7)).toBe("Çok fazla deneme yapıldı. 7 dakika sonra yeniden deneyin.");
    expect(getDict("en").lock.errors.rateLimited(1)).toContain("1 minute.");
    expect(getDict("en").lock.errors.rateLimited(7)).toContain("7 minutes.");
  });

  test("both languages have the same lock keys", () => {
    expect(Object.keys(getDict("tr").lock).sort()).toEqual(Object.keys(getDict("en").lock).sort());
    expect(Object.keys(getDict("tr").lock.errors).sort()).toEqual(Object.keys(getDict("en").lock.errors).sort());
  });
});
