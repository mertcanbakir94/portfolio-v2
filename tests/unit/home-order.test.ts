import { describe, expect, test } from "vitest";
import { HOME_SECTIONS } from "@/lib/cms/home-config";
import { HOME_ORDER, homeOrder, inPageOrder } from "@/lib/home-order";

describe("order of the home page's sections", () => {
  test("is the page's own order until the panel saves one", () => {
    expect(homeOrder()).toEqual([...HOME_ORDER]);
    expect(homeOrder([])).toEqual([...HOME_ORDER]);
  });

  test("covers every section of the panel except the hero and the footer, which stay in place", () => {
    const movable = HOME_SECTIONS.map((section) => section.id).filter((id) => id !== "hero" && id !== "footer");
    expect([...HOME_ORDER].sort()).toEqual(movable.sort());
  });

  test("keeps a saved order, dropping repeats and names that cannot be moved", () => {
    const saved = ["photos", "hero", "contact", "photos", "work", "gone", "approach", "caps", "roots", "experience"];
    expect(homeOrder(saved)).toEqual(["photos", "contact", "work", "approach", "caps", "roots", "experience"]);
  });

  test("puts a section the saved order does not know after the one it follows by default", () => {
    expect(homeOrder(["contact", "approach", "caps", "roots", "experience", "work"])).toEqual(["contact", "approach", "photos", "caps", "roots", "experience", "work"]);
    expect(homeOrder(["contact", "experience", "roots", "caps", "approach", "photos"])[0]).toBe("work");
  });

  test("puts the menu entries in page order", () => {
    const nav = ["work", "experience", "approach", "contact"] as const;
    expect(inPageOrder(nav, homeOrder())).toEqual([...nav]);
    expect(inPageOrder(nav, homeOrder(["approach", "contact", "work", "experience", "roots", "caps", "photos"]))).toEqual(["approach", "contact", "work", "experience"]);
  });
});
