import { describe, expect, it } from "vitest";
import { httpsOnly } from "@/lib/https-only";
import { siteContentSecurityPolicy } from "@/lib/site-csp";

describe("httpsOnly", () => {
  it("is on in production and off in development", () => {
    expect(httpsOnly({ NODE_ENV: "production" })).toBe(true);
    expect(httpsOnly({ NODE_ENV: "development" })).toBe(false);
  });

  it("is off for the browser tests' plain-http server", () => {
    expect(httpsOnly({ NODE_ENV: "production", E2E_PLAIN_HTTP: "1" })).toBe(false);
  });

  it("ignores the test flag on Vercel", () => {
    expect(httpsOnly({ NODE_ENV: "production", E2E_PLAIN_HTTP: "1", VERCEL: "1" })).toBe(true);
  });
});

describe("siteContentSecurityPolicy upgrade", () => {
  it("upgrades requests in production by default, and not when told not to", () => {
    expect(siteContentSecurityPolicy("n", false)).toContain("upgrade-insecure-requests");
    expect(siteContentSecurityPolicy("n", true)).not.toContain("upgrade-insecure-requests");
    expect(siteContentSecurityPolicy("n", false, false)).not.toContain("upgrade-insecure-requests");
  });
});
