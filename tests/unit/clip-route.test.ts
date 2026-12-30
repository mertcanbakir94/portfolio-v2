import { describe, expect, test, vi } from "vitest";

vi.mock("@/lib/site-content/media-access", async (original) => ({
  ...(await original<typeof import("@/lib/site-content/media-access")>()),
  mediaAccess: async () => "public",
}));

import { GET } from "@/app/work/[slug]/[file]/route";

const get = (file: string, range?: string) =>
  GET(new Request(`http://localhost/work/swipix/${file}`, { headers: range ? { Range: range } : {} }), { params: Promise.resolve({ slug: "swipix", file }) });

describe("a clip at /work/<slug>/<file>", () => {
  test("answers a range, and keeps the CDN from storing the whole file in its place", async () => {
    const part = await get("swipe-steps-5.mp4", "bytes=0-1");
    expect(part.status).toBe(206);
    expect(part.headers.get("Content-Length")).toBe("2");
    const whole = await get("swipe-steps-5.mp4");
    expect(whole.status).toBe(200);
    for (const response of [part, whole]) expect(response.headers.get("Vercel-CDN-Cache-Control")).toBe("no-store");
  });

  test("leaves images to the CDN", async () => {
    expect((await get("step-1.png")).headers.get("Vercel-CDN-Cache-Control")).toBeNull();
  });
});
