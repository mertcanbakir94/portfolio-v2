/* ============================================================
   Mockup images drawn on a light ground (white or the page's grey)
   show as light boxes on the dark theme, and dark drawings with no
   ground vanish. For those the site ships
   a second file beside the original, `<name>-dark.webp`: the same
   picture with the ground cut away, or drawn light. CaseImage shows the one that
   fits the theme. When you add such an image, add its cut-out and
   its name here (tests/unit/dark-variants.test.ts checks both).
   ============================================================ */

const NAMES: Readonly<Record<string, readonly string[]>> = {
  caregarden: [
    "assist-phones",
    "explore-phones",
    "key-explore-cards",
    "key-home",
    "key-login",
    "key-select-services",
    "key-upcoming",
    "key-venue-profile",
    "step-confirm",
    "step-professional",
    "step-services",
    "step-time",
  ],
  swipix: ["archive", "key-1", "key-2", "key-3", "key-4", "key-5", "key-6", "onboarding", "step-1", "step-2", "step-3", "step-4", "swipe-steps-5"],
  tovivu: [
    "bento-type",
    "habit-hand",
    "key-flashcards",
    "key-gems",
    "key-home",
    "key-mock-exams",
    "key-player",
    "key-question-bank",
    "lessons-hand",
    "plan-phones",
    "setup-phones",
  ],
  "uyar-global": ["calculator-steps-phone", "phone-about", "phone-contact", "phone-detail", "phone-home"],
};

/** The files that have a dark version, as `/work/<slug>/<name>`. */
export const DARK_VARIANTS: ReadonlySet<string> = new Set(Object.entries(NAMES).flatMap(([slug, names]) => names.map((name) => `/work/${slug}/${name}`)));

/** The dark theme's version of an image (or of a clip's first frame), or null when the file is shown as it is. */
export function darkVariantOf(path: string): string | null {
  const name = path.replace(/\.[a-z0-9]+$/i, "");
  return DARK_VARIANTS.has(name) ? `${name}-dark.webp` : null;
}
