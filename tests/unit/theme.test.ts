import { describe, expect, test } from "vitest";
import { projectSchema } from "@/lib/cms/schema";
import { buildSeed } from "@/lib/cms/seed";
import { fallbackTheme } from "@/lib/cms/theme";
import path from "node:path";

const PUBLIC_DIR = path.join(process.cwd(), "public");

describe("case study colours", () => {
  test("the seeded projects keep the colours written in lib/projects", async () => {
    const seed = await buildSeed(PUBLIC_DIR);
    const caregarden = seed.projects.find((doc) => doc.data.slug === "caregarden");
    expect(caregarden?.data.theme).toMatchObject({ brand: "#6172F3", accent: "#15B79E" });
  });

  test("accepts #rrggbb colours and refuses anything else", async () => {
    const seed = await buildSeed(PUBLIC_DIR);
    const project = seed.projects.find((doc) => doc.data.theme)!.data;
    const theme = { brand: "#112233", brandInk: "#ffffff", accent: "#AABBCC", accentInk: "#000000" };
    expect(projectSchema.safeParse({ ...project, theme }).success).toBe(true);
    expect(projectSchema.safeParse({ ...project, theme: { ...theme, primary: "#123456", primaryInk: "#fefefe" } }).success).toBe(true);

    const bad = projectSchema.safeParse({ ...project, theme: { ...theme, brand: "red" } });
    expect(bad.success).toBe(false);
    expect(bad.error?.issues[0]).toMatchObject({ path: ["theme", "brand"], message: "color" });
    expect(projectSchema.safeParse({ ...project, theme: { ...theme, accent: "#abc" } }).success).toBe(false);
  });

  test("a project without colours falls back to its cover, as the case study does", () => {
    expect(fallbackTheme({ field: "#0b1220", ink: "#ffffff" })).toEqual({ brand: "#0b1220", brandInk: "#ffffff", accent: "#ffffff", accentInk: "#0a0a0a" });
  });
});
