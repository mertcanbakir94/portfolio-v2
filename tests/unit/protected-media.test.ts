import { describe, expect, it } from "vitest";
import { coverFiles, isLockedSrc, markLockedMedia, mediaProject, withoutMark } from "@/lib/site-content/protected-media";
import type { Project } from "@/lib/work";

const project = {
  slug: "tovivu",
  cover: { field: "#000", ink: "#fff", motif: "roadmap", src: "/panel/media/file/tovivu/cover-1a2b3c4d.jpg", art: { src: "/work/tovivu/hero-cover.png", ratio: "1 / 1" } },
  sections: [
    { kind: "media", media: { src: "/work/tovivu/home.png", full: "/work/tovivu/home-full.png", alt: { en: "", tr: "" } } },
    { kind: "media", media: { src: "/panel/media/file/tovivu/flow-0011aabb.png" } },
    { kind: "media", media: { src: "/work/other/elsewhere.png" } },
    { kind: "text", body: "/work/tovivu/ in a sentence" },
  ],
} as unknown as Project;

describe("mediaProject", () => {
  it("reads the project slug from site and uploaded media paths", () => {
    expect(mediaProject("/work/tovivu/home.png")).toBe("tovivu");
    expect(mediaProject("/panel/media/file/tovivu/a-1.png")).toBe("tovivu");
    expect(mediaProject("/work/tovivu/home.png#locked")).toBe("tovivu");
  });

  it("returns null for anything else", () => {
    expect(mediaProject("/panel/media/file/site/logo.svg")).toBe("site");
    expect(mediaProject("/en/work/tovivu")).toBeNull();
    expect(mediaProject("https://example.com/work/tovivu/a.png")).toBeNull();
    expect(mediaProject("/work/tovivu")).toBeNull();
  });
});

describe("coverFiles", () => {
  it("collects the images shown on the public card", () => {
    expect(coverFiles(project)).toEqual(new Set(["/panel/media/file/tovivu/cover-1a2b3c4d.jpg", "/work/tovivu/hero-cover.png"]));
  });
});

describe("markLockedMedia", () => {
  it("marks the project's own media but not its cover images", () => {
    const marked = markLockedMedia(project) as unknown as { cover: Project["cover"]; sections: { media?: { src: string; full?: string }; body?: string }[] };
    expect(marked.sections[0].media?.src).toBe("/work/tovivu/home.png#locked");
    expect(marked.sections[0].media?.full).toBe("/work/tovivu/home-full.png#locked");
    expect(marked.sections[1].media?.src).toBe("/panel/media/file/tovivu/flow-0011aabb.png#locked");
    expect(marked.cover.art?.src).toBe("/work/tovivu/hero-cover.png");
    expect(marked.cover.src).toBe("/panel/media/file/tovivu/cover-1a2b3c4d.jpg");
  });

  it("leaves other projects' media and plain text alone, and does not change the input", () => {
    const marked = markLockedMedia(project) as unknown as { sections: { media?: { src: string }; body?: string }[] };
    expect(marked.sections[2].media?.src).toBe("/work/other/elsewhere.png");
    expect(marked.sections[3].body).toBe("/work/tovivu/ in a sentence");
    expect((project as unknown as { sections: { media: { src: string } }[] }).sections[0].media.src).toBe("/work/tovivu/home.png");
  });
});

describe("isLockedSrc / withoutMark", () => {
  it("recognises and strips the marker", () => {
    expect(isLockedSrc("/work/tovivu/home.png#locked")).toBe(true);
    expect(isLockedSrc("/work/tovivu/home.png")).toBe(false);
    expect(withoutMark("/work/tovivu/home.png#locked")).toBe("/work/tovivu/home.png");
  });
});

describe("ownsMedia / referencesMedia (renamed projects)", () => {
  it("counts a folder no current project owns as the locked project's own, never the site folder", async () => {
    const { ownsMedia } = await import("@/lib/site-content/protected-media");
    const slugs = new Set(["tovivu", "other"]);
    expect(ownsMedia("/panel/media/file/tovivu/a-1.png", "tovivu", slugs)).toBe(true);
    expect(ownsMedia("/panel/media/file/tovivu-old/a-1.png", "tovivu", slugs)).toBe(true);
    expect(ownsMedia("/panel/media/file/other/a-1.png", "tovivu", slugs)).toBe(false);
    expect(ownsMedia("/panel/media/file/site/logo.svg", "tovivu", slugs)).toBe(false);
    expect(ownsMedia("/panel/media/file/tovivu-old/a-1.png", "tovivu")).toBe(false);
  });

  it("marks media left in an earlier slug's folder when the slugs are known", () => {
    const renamed = { ...project, sections: [{ media: { src: "/panel/media/file/tovivu-old/flow-1.png" } }] } as unknown as Project;
    const marked = markLockedMedia(renamed, new Set(["tovivu"])) as unknown as { sections: { media: { src: string } }[] };
    expect(marked.sections[0].media.src).toBe("/panel/media/file/tovivu-old/flow-1.png#locked");
  });

  it("finds a path anywhere in a project, marked or not", async () => {
    const { referencesMedia } = await import("@/lib/site-content/protected-media");
    expect(referencesMedia(project, "/work/tovivu/home.png")).toBe(true);
    expect(referencesMedia(markLockedMedia(project), "/work/tovivu/home.png")).toBe(true);
    expect(referencesMedia(project, "/work/tovivu/missing.png")).toBe(false);
  });
});
