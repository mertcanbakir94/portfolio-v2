import { describe, expect, test } from "vitest";
import { personLinkLabel, profileHref, profileSite } from "@/lib/case-study/people";
import {
  CORNER_R,
  SOURCE_CARDS,
  TARGET_CARD,
  TRUNK_X,
  branchPath,
  cqw,
  leftMiddle,
  rightMiddle,
  structureConnectors,
} from "@/lib/case-study/product-structure-layout";
import { isProductStructure, type AppStructure, type ProductNode, type ProductStructure } from "@/lib/case-study/types";
import { INDUSTRY_IDS, newProjectSchema } from "@/lib/cms/schema";
import { parseProjectQuery } from "@/lib/cms/services/projects";
import { contrastRatio, isDarkHex, readsWhiteOn } from "@/lib/color";
import { countUpValue } from "@/lib/motion";
import { INDUSTRIES, INDUSTRY_LABEL } from "@/lib/work-types";

describe("industries", () => {
  test("ends with photo management, after industrial B2B, labelled in both languages", () => {
    expect(INDUSTRIES.slice(0, 8)).toEqual(["healthcare", "saas", "logistics", "ecommerce", "education", "beauty", "industrial", "photo"]);
    expect(INDUSTRY_LABEL.beauty).toEqual({ en: "Beauty & wellness", tr: "Güzellik ve bakım" });
    expect(INDUSTRY_LABEL.industrial).toEqual({ en: "Industrial B2B", tr: "Endüstriyel B2B" });
    expect(INDUSTRY_LABEL.photo).toEqual({ en: "Photo management", tr: "Fotoğraf yönetimi" });
  });

  test("gives every industry a label in both languages", () => {
    for (const industry of INDUSTRIES) {
      expect(INDUSTRY_LABEL[industry].en.trim()).not.toBe("");
      expect(INDUSTRY_LABEL[industry].tr.trim()).not.toBe("");
    }
  });

  test("the panel accepts exactly the industries the site knows, in the same order", () => {
    expect([...INDUSTRY_IDS]).toEqual([...INDUSTRIES]);
  });

  test("a new project and the list filter take beauty and still refuse an unknown industry", () => {
    const input = { title: { en: "New Case", tr: "Yeni Vaka" }, slug: "new-case", company: "Acme" };

    expect(newProjectSchema.safeParse({ ...input, industry: "beauty" }).success).toBe(true);
    expect(newProjectSchema.safeParse({ ...input, industry: "space-tourism" }).success).toBe(false);
    expect(parseProjectQuery({ industry: "beauty" }).industry).toBe("beauty");
    expect(parseProjectQuery({ industry: "space-tourism" }).industry).toBe("all");
  });
});

describe("people on a project", () => {
  test("keeps a web address as the link of a tag", () => {
    expect(profileHref({ name: "Ada", href: "https://www.linkedin.com/in/ada" })).toBe("https://www.linkedin.com/in/ada");
    expect(profileHref({ name: "Ada", href: "  https://example.test/ada  " })).toBe("https://example.test/ada");
  });

  test("gives no link for a missing, malformed or non-web address", () => {
    expect(profileHref({ name: "Ada" })).toBeUndefined();
    expect(profileHref({ name: "Ada", href: "" })).toBeUndefined();
    expect(profileHref({ name: "Ada", href: "linkedin.com/in/ada" })).toBeUndefined();
    expect(profileHref({ name: "Ada", href: "javascript:alert(1)" })).toBeUndefined();
    expect(profileHref({ name: "Ada", href: "mailto:ada@example.test" })).toBeUndefined();
    expect(profileHref({ name: "Ada", href: "https://user:secret@example.test/ada" })).toBeUndefined();
  });

  test("names the site of a known profile address, with or without a subdomain", () => {
    expect(profileSite("https://www.linkedin.com/in/ada")).toBe("LinkedIn");
    expect(profileSite("https://tr.linkedin.com/in/ada")).toBe("LinkedIn");
    expect(profileSite("https://linkedin.com/in/ada")).toBe("LinkedIn");
    expect(profileSite("https://github.com/ada")).toBe("GitHub");
  });

  test("does not name an unknown site, a look-alike host or a malformed address", () => {
    expect(profileSite("https://example.test/ada")).toBeUndefined();
    expect(profileSite("https://notlinkedin.com/in/ada")).toBeUndefined();
    expect(profileSite("https://linkedin.com.example.test/in/ada")).toBeUndefined();
    expect(profileSite("not a url")).toBeUndefined();
  });

  test("announces a linked tag by name, site and that it opens in a new tab", () => {
    const words = { profile: "profile", newTab: "(opens in a new tab)" };

    expect(personLinkLabel("Ada Lovelace", "https://www.linkedin.com/in/ada", words)).toBe("Ada Lovelace, LinkedIn (opens in a new tab)");
    expect(personLinkLabel("Ada Lovelace", "https://example.test/ada", words)).toBe("Ada Lovelace, profile (opens in a new tab)");
  });
});

describe("aside diagrams", () => {
  const node: ProductNode = { title: { en: "App", tr: "Uygulama" }, text: { en: "Text", tr: "Metin" }, media: { alt: { en: "", tr: "" }, ratio: "208 / 92" } };
  const products: ProductStructure = {
    kind: "products",
    groups: { sources: { en: "Customer", tr: "Müşteri" }, target: { en: "Business", tr: "İşletme" } },
    sources: [node, node],
    target: node,
    edge: { en: "Booking", tr: "Randevu" },
    alt: { en: "Three products", tr: "Üç ürün" },
  };
  const app: AppStructure = {
    picker: "TYT",
    tabs: { en: ["Home"], tr: ["Anasayfa"] },
    menuTitle: { en: "Side menu", tr: "Yan menü" },
    menu: { en: [], tr: [] },
    alt: { en: "A phone", tr: "Bir telefon" },
  };

  test("tells a product structure from the app structure, which has no kind", () => {
    expect(isProductStructure(products)).toBe(true);
    expect(isProductStructure(app)).toBe(false);
  });
});

describe("product-structure connectors", () => {
  test("anchors on the middle of the facing card edges", () => {
    expect(rightMiddle({ x: 32, y: 64, w: 208, h: 170 })).toEqual({ x: 240, y: 149 });
    expect(leftMiddle({ x: 352, y: 174, w: 208, h: 202 })).toEqual({ x: 352, y: 275 });
  });

  test("runs right to the trunk, turns with a rounded corner and follows the trunk down or up", () => {
    expect(branchPath({ x: 240, y: 149 }, 288, 275, 12)).toBe("M240 149H276A12 12 0 0 1 288 161V275");
    expect(branchPath({ x: 240, y: 401 }, 288, 275, 12)).toBe("M240 401H276A12 12 0 0 0 288 389V275");
  });

  test("stays a straight line when the start is level with the trunk's end", () => {
    expect(branchPath({ x: 240, y: 275 }, 288, 275, 12)).toBe("M240 275H288");
  });

  test("shrinks the corner when there is no room for the full radius", () => {
    expect(branchPath({ x: 240, y: 269 }, 288, 275, 12)).toBe("M240 269H282A6 6 0 0 1 288 275V275");
    expect(branchPath({ x: 284, y: 149 }, 288, 275, 12)).toBe("M284 149H284A4 4 0 0 1 288 153V275");
  });

  test("merges both sources at the height of the target's middle and ends in an arrow just short of the target", () => {
    const c = structureConnectors(SOURCE_CARDS, TARGET_CARD, TRUNK_X, CORNER_R);

    expect(c.starts).toEqual([
      { x: 240, y: 149 },
      { x: 240, y: 401 },
    ]);
    expect(c.junction).toEqual({ x: 288, y: 275 });
    expect(c.branches).toEqual(["M240 149H276A12 12 0 0 1 288 161V275", "M240 401H276A12 12 0 0 0 288 389V275"]);
    expect(c.tip.y).toBe(275);
    expect(c.tip.x).toBeLessThan(TARGET_CARD.x);
    expect(c.tip.x).toBeGreaterThan(TRUNK_X);
    expect(c.edge).toBe(`M288 275H${c.tip.x}`);
    expect(c.head).toBe(`M${c.tip.x - 6} 269L${c.tip.x} 275L${c.tip.x - 6} 281`);
  });

  test("keeps the trunk in the gap between the two columns", () => {
    expect(TRUNK_X).toBeGreaterThan(SOURCE_CARDS[0].x + SOURCE_CARDS[0].w);
    expect(TRUNK_X).toBeLessThan(TARGET_CARD.x);
  });

  test("turns a length on the 592px canvas into a share of the figure's width", () => {
    expect(cqw(592)).toBe("100cqw");
    expect(cqw(148)).toBe("25cqw");
    expect(cqw(14)).toBe("2.3649cqw");
    expect(cqw(0)).toBe("0cqw");
  });
});

describe("count-up number", () => {
  test("follows the animation while motion is allowed", () => {
    expect(countUpValue(0, 213, false)).toBe(0);
    expect(countUpValue(87.4, 213, false)).toBe(87.4);
    expect(countUpValue(213, 213, false)).toBe(213);
  });

  test("shows the final number with reduced motion, wherever the animation was left", () => {
    // the number waits at its start value off-screen; the setting arrives after hydration and must win over that
    expect(countUpValue(0, 213, true)).toBe(213);
    expect(countUpValue(87.4, 213, true)).toBe(213);
    expect(countUpValue(213, 213, true)).toBe(213);
  });
});

describe("dark surfaces", () => {
  test("a colour below the luminance limit counts as dark, a lighter one does not", () => {
    expect(isDarkHex("#6172F3")).toBe(true);
    expect(isDarkHex("#15B79E")).toBe(true);
    expect(isDarkHex("#121926")).toBe(true);
    expect(isDarkHex("#E0EAFF")).toBe(false);
    expect(isDarkHex("#ffffff")).toBe(false);
  });

  test("an unknown format counts as light", () => {
    expect(isDarkHex("rgb(0, 0, 0)")).toBe(false);
    expect(isDarkHex("#000")).toBe(false);
  });
});

describe("contrast between two colours", () => {
  test("runs from 1 for the same colour to 21 for black on white", () => {
    expect(contrastRatio("#ffffff", "#ffffff")).toBe(1);
    expect(contrastRatio("#000000", "#ffffff")).toBe(21);
  });

  test("is the same whichever colour is named first", () => {
    expect(contrastRatio("#15B79E", "#ffffff")).toBe(contrastRatio("#ffffff", "#15B79E"));
  });

  test("gives the WCAG ratio of white on the CareGarden colours", () => {
    expect(contrastRatio("#ffffff", "#6172F3")).toBeCloseTo(4.03, 1);
    expect(contrastRatio("#ffffff", "#15B79E")).toBeCloseTo(2.53, 1);
  });

  test("has no answer for a colour it cannot read", () => {
    expect(contrastRatio("rgb(0, 0, 0)", "#ffffff")).toBeUndefined();
    expect(contrastRatio("#ffffff", "#000")).toBeUndefined();
  });
});

describe("swatch text colour", () => {
  test("stays white on a colour white has at least 3:1 against", () => {
    expect(readsWhiteOn("#6172F3")).toBe(true);
    expect(readsWhiteOn("#121926")).toBe(true);
    expect(readsWhiteOn("#000000")).toBe(true);
  });

  test("turns to ink where white would fall below 3:1", () => {
    expect(readsWhiteOn("#15B79E")).toBe(false);
    expect(readsWhiteOn("#E0EAFF")).toBe(false);
    expect(readsWhiteOn("#ffffff")).toBe(false);
  });

  test("switches at 3:1", () => {
    // #949494 is the lightest grey that still has 3:1 against white (3.03:1); one step lighter is 2.995:1
    expect(readsWhiteOn("#949494")).toBe(true);
    expect(readsWhiteOn("#959595")).toBe(false);
  });

  test("an unknown format takes ink, as a light colour does", () => {
    expect(readsWhiteOn("rgb(0, 0, 0)")).toBe(false);
    expect(readsWhiteOn("#000")).toBe(false);
  });
});
