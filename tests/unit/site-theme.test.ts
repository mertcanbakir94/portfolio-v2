import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { contrastRatio } from "@/lib/color";
import { siteContentSecurityPolicy } from "@/lib/site-csp";
import { THEME_SCRIPT, THEME_SCRIPT_HASH } from "@/lib/theme";

const css = readFileSync("app/globals.css", "utf8");

/** The #rrggbb tokens of a block, with var() references to other tokens followed. */
function tokens(block: string, base: Record<string, string> = {}): Record<string, string> {
  const found = { ...base };
  for (const [, name, value] of block.matchAll(/--color-([a-z0-9-]+):\s*([^;]+);/g)) found[name] = value.trim();
  for (const [name, value] of Object.entries(found)) {
    const ref = /^var\(--color-([a-z0-9-]+)\)$/.exec(value);
    if (ref) found[name] = found[ref[1]];
  }
  return found;
}

const start = css.indexOf("@theme");
const light = tokens(css.slice(start, css.indexOf("\n}", start)));
const darkStart = css.indexOf('[data-theme="dark"] {');
const dark = tokens(css.slice(darkStart, css.indexOf("\n}", darkStart)), light);

describe("theme script", () => {
  it("is allowed by its hash in the script policy of the pages with a nonce", () => {
    expect(THEME_SCRIPT_HASH).toBe(`sha256-${createHash("sha256").update(THEME_SCRIPT).digest("base64")}`);
    expect(siteContentSecurityPolicy("abc", false)).toContain(`'${THEME_SCRIPT_HASH}'`);
  });
});

describe.each([
  ["light", light],
  ["dark", dark],
])("%s theme tokens", (_, t) => {
  it.each(["paper", "surface", "inset", "inset-2"])("text reads on %s", (ground) => {
    expect(contrastRatio(t.fg, t[ground])).toBeGreaterThanOrEqual(7);
    expect(contrastRatio(t["fog-ink"], t[ground])).toBeGreaterThanOrEqual(4.5);
  });

  it("filled buttons and errors read", () => {
    expect(contrastRatio(t["on-solid"], t.solid)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(t["on-solid"], t["solid-hover"])).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(t.danger, t.surface)).toBeGreaterThanOrEqual(4.5);
  });
});
