// The home page comes prerendered (no server or database wait); every other page keeps its nonce policy.
import { expect, test, type APIResponse } from "@playwright/test";

const policyOf = (response: APIResponse): string => response.headers()["content-security-policy"] ?? "";

test.describe("the prerendered home page", () => {
  for (const path of ["/tr", "/en"]) {
    test(`${path} is served from the prerendered copy with a policy of its own`, async ({ request }) => {
      await request.get(path); // an earlier spec may have published: this visit makes the copy again
      const response = await request.get(path);

      expect(response.status()).toBe(200);
      expect(response.headers()["x-nextjs-cache"]).toBe("HIT");
      expect(policyOf(response)).toContain("script-src 'self' 'unsafe-inline'");
      expect(policyOf(response)).toContain("frame-ancestors 'none'");
    });
  }

  test("case studies and the 404 page keep a fresh nonce per visit", async ({ request }) => {
    const nonceOf = (response: APIResponse) => /'nonce-([^']+)'/.exec(policyOf(response))?.[1];
    for (const path of ["/tr/work/tovivu", "/tr/boyle-bir-sayfa-yok"]) {
      const [first, second] = [await request.get(path), await request.get(path)];

      expect(policyOf(first)).toContain("'strict-dynamic'");
      expect(policyOf(first)).not.toMatch(/script-src[^;]*'unsafe-inline'/);
      expect(nonceOf(first)).toBeTruthy();
      expect(nonceOf(first)).not.toBe(nonceOf(second));
      expect(await first.text()).toContain(`nonce="${nonceOf(first)}"`);
    }
  });
});

test.describe("the address without a language", () => {
  const cases: [string, Record<string, string>, string][] = [
    ["a Turkish browser", { "accept-language": "tr-TR,tr;q=0.9,en;q=0.8" }, "/tr"],
    ["Turkish as a second language", { "accept-language": "en-US,en;q=0.9, tr;q=0.8" }, "/tr"],
    ["another language", { "accept-language": "de-DE,de;q=0.9" }, "/en"],
    ["a language that only starts like Turkish", { "accept-language": "trv,en;q=0.5" }, "/en"],
    ["a saved choice over the browser's language", { "accept-language": "tr-TR", cookie: "lang=en" }, "/en"],
    ["a saved Turkish choice", { "accept-language": "en-US", cookie: "theme=dark; lang=tr" }, "/tr"],
  ];
  for (const [name, headers, target] of cases) {
    test(`${name} leads to ${target}`, async ({ request }) => {
      const response = await request.get("/", { headers, maxRedirects: 0 });

      expect(response.status()).toBe(307);
      expect(new URL(response.headers().location, "http://localhost").pathname).toBe(target);
    });
  }

  test("on the panel's host it is the panel's", async ({ request }) => {
    const headers = { host: "panel.localhost", "accept-language": "tr-TR" };
    const home = await request.get("/", { headers, maxRedirects: 0 });
    expect(home.headers().location ?? "").not.toMatch(/\/(tr|en)$/);
    expect((await request.get("/tr", { headers, maxRedirects: 0 })).headers()["x-robots-tag"]).toContain("noindex");
  });
});
