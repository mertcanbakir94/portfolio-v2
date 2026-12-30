import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { VIEWPORTS, collectErrors, overflowsSideways, tabKey } from "./helpers";

/* The photographs on the home page: two rows that drift apart, and the full-screen viewer. */

const DRIFT_MS = 700;

/** How far each row's track has moved, in px. */
const positions = (page: Page) =>
  page.locator(".photo-track").evaluateAll((tracks) => tracks.map((track) => new DOMMatrix(getComputedStyle(track).transform).m41));

const playStates = (page: Page) => page.locator(".photo-track").evaluateAll((tracks) => tracks.map((track) => track.getAnimations()[0]?.playState));

async function drift(page: Page): Promise<number[]> {
  const before = await positions(page);
  await page.waitForTimeout(DRIFT_MS);
  const after = await positions(page);
  return after.map((x, i) => x - before[i]);
}

async function goToSection(page: Page): Promise<void> {
  await page.goto("/tr");
  await page.locator("#photos").scrollIntoViewIfNeeded();
  await page.locator(".photo-rows").evaluate((rows) => rows.scrollIntoView({ block: "center" }));
}

async function openSection(page: Page): Promise<void> {
  await goToSection(page);
  await expect.poll(() => playStates(page)).toEqual(["running", "running"]);
}

/** A photo that is whole on screen right now. */
async function clickAPhoto(page: Page): Promise<void> {
  const point = await page.locator(".photo-thumb").evaluateAll((thumbs) => {
    for (const thumb of thumbs) {
      const { left, right, top, height } = thumb.getBoundingClientRect();
      if (left > 40 && right < window.innerWidth - 40) return { x: (left + right) / 2, y: top + height / 2 };
    }
    return null;
  });
  if (!point) throw new Error("no whole photo on screen");
  await page.mouse.click(point.x, point.y);
}

test("the upper row drifts right, the lower one left, and the button stops both", async ({ page }) => {
  await openSection(page);
  const [upper, lower] = await drift(page);
  expect(upper).toBeGreaterThan(0);
  expect(lower).toBeLessThan(0);

  await page.getByRole("button", { name: "Fotoğrafların kaymasını durdur" }).click();
  await page.mouse.move(2, 2);
  await expect.poll(() => playStates(page)).toEqual(["paused", "paused"]); // slows down first
  expect(await drift(page)).toEqual([0, 0]);
  await page.getByRole("button", { name: "Fotoğrafları kaydır" }).click();
  await page.mouse.move(2, 2);
  expect((await drift(page))[0]).toBeGreaterThan(0);
});

test("a row slows down under the cursor instead of freezing", async ({ page }) => {
  await openSection(page);
  await page.waitForTimeout(2000); // past the faster entrance
  const steps = await page.evaluate(async () => {
    const row = document.querySelector(".photo-row")!;
    const track = row.querySelector(".photo-track")!;
    const x = () => new DOMMatrix(getComputedStyle(track).transform).m41;
    row.dispatchEvent(new PointerEvent("pointerover", { bubbles: true, pointerType: "mouse" }));
    const seen = [x()];
    const start = performance.now();
    while (performance.now() - start < 900) {
      await new Promise(requestAnimationFrame);
      seen.push(x());
    }
    return seen.slice(1).map((now, i) => now - seen[i]);
  });
  expect(Math.min(...steps)).toBeGreaterThanOrEqual(-0.01); // never back
  expect(steps.reduce((sum, step) => sum + step, 0)).toBeGreaterThan(2); // still rolls on for a moment
  expect(steps.at(-1)).toBe(0);
});

test("every visit has its own order, and no photo is in both rows", async ({ page }) => {
  const orders = new Set<string>();
  for (let visit = 0; visit < 3; visit++) {
    await openSection(page);
    const rows = await page.locator(".photo-row").evaluateAll((all) =>
      all.map((row) => [...row.querySelectorAll(".photo-set:not([aria-hidden]) .photo-thumb")].map((thumb) => /placeholder-\d+/.exec(thumb.querySelector("img")!.src)?.[0])),
    );
    expect(rows.map((row) => row.length)).toEqual([5, 5]);
    expect(new Set(rows.flat()).size).toBe(10);
    orders.add(rows.flat().join());
  }
  expect(orders.size).toBeGreaterThan(1);
});

test("the rows rest while they are off screen", async ({ page }) => {
  await openSection(page);
  await page.evaluate(() => window.scrollTo(0, 0));
  await expect.poll(() => playStates(page)).toEqual(["paused", "paused"]);
});

test("place and year show only in the viewer, over a blurred 50% black", async ({ page }) => {
  await openSection(page);
  await expect(page.locator("#photos")).not.toContainText("Yer adı");
  await clickAPhoto(page);

  const viewer = page.getByRole("dialog", { name: "Fotoğraf" });
  await expect(viewer).toBeVisible();
  await expect(viewer).toContainText("Yer adı, yıl");
  await expect(viewer).toBeFocused(); // no focus ring on a button after a click
  const ground = () =>
    viewer.evaluate((dialog) => {
      const style = getComputedStyle(dialog, "::backdrop");
      return `${style.backgroundColor} ${style.backdropFilter || style.getPropertyValue("-webkit-backdrop-filter")}`;
    });
  await expect.poll(ground).toBe("rgba(0, 0, 0, 0.5) blur(24px)"); // once it has grown in
  await expect.poll(() => playStates(page)).toEqual(["paused", "paused"]);
  // nothing under the blur blurs by itself: Safari stacks the two badly
  expect(await page.locator(".nav-slot").evaluate((nav) => getComputedStyle(nav).backdropFilter)).toBe("none");

  // whole photo, never cropped or out of the screen
  const frame = await viewer.locator("[data-frame]").boundingBox();
  expect(frame && frame.x >= 0 && frame.y >= 0 && frame.x + frame.width <= 1440 && frame.y + frame.height <= 900).toBe(true);

  // the ground leaves by losing its blur, not by fading: a faded blur shows the sharp page through it
  await page.mouse.click(8, 450); // beside the photo
  expect(await viewer.evaluate((dialog) => getComputedStyle(dialog, "::backdrop").opacity)).toBe("1");
  await expect(viewer).toHaveCount(0);
  await expect.poll(() => playStates(page)).toEqual(["running", "running"]);
});

test("a tag beside the cursor says what a click does, and leaves with it", async ({ page }) => {
  await openSection(page);
  const tag = page.locator('#photos [aria-hidden] > span', { hasText: "Büyüt" });
  await expect(tag).toHaveCount(0);
  await page.mouse.move(700, 420);
  await page.mouse.move(702, 420);
  await expect(tag).toBeVisible();
  await page.mouse.move(700, 60); // away from the rows
  await expect(tag).toHaveCount(0);
  await clickAPhoto(page);
  await expect(page.getByRole("dialog", { name: "Fotoğraf" })).toBeVisible();
  await expect(tag).toHaveCount(0);
});

test("on a phone the photo keeps 12px from both sides", async ({ page }) => {
  await page.setViewportSize(VIEWPORTS.phone);
  await openSection(page);
  await page.locator('.photo-set:not([aria-hidden]) [data-photo="1"]').evaluate((thumb: HTMLElement) => thumb.click()); // may be off screen
  const frame = page.locator("dialog.photo-viewer [data-frame]");
  // measured until the photo has grown into place: how long that takes depends on the machine
  await expect(async () => {
    const box = await frame.boundingBox();
    expect(box?.x).toBeCloseTo(12, 0);
    expect(VIEWPORTS.phone.width - (box?.x ?? 0) - (box?.width ?? 0)).toBeCloseTo(12, 0);
  }).toPass({ timeout: 5_000 });
});

test("works with the keyboard alone, and gives focus back", async ({ page, browserName }) => {
  await openSection(page);
  await page.getByRole("button", { name: "Fotoğrafların kaymasını durdur" }).focus();
  await page.keyboard.press(tabKey(browserName));
  const first = page.locator('.photo-set:not([aria-hidden]) [data-photo="0"]');
  await expect(first).toBeFocused();
  await expect(first).toBeInViewport();
  await page.keyboard.press("Enter");

  const viewer = page.getByRole("dialog", { name: "Fotoğraf" });
  await expect(viewer).toContainText("1 / 10");
  await expect(viewer.getByRole("button", { name: "Kapat" })).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await expect(viewer).toContainText("2 / 10");
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("ArrowLeft");
  await expect(viewer).toContainText("10 / 10");
  await page.keyboard.press("Escape");
  await expect(viewer).toHaveCount(0);
  await expect(first).toBeFocused();
});

test("one photo slides into the next, quickly, and leaves nothing behind", async ({ page }) => {
  await openSection(page);
  await clickAPhoto(page);
  const viewer = page.getByRole("dialog", { name: "Fotoğraf" });
  await page.waitForTimeout(600); // opened
  const during = await viewer.evaluate((dialog) => {
    const next = dialog.querySelector<HTMLButtonElement>('button[aria-label="Sonraki fotoğraf"]')!;
    next.click();
    next.click(); // faster than the animation
    return new Promise<{ frames: number; longest: number }>((resolve) =>
      requestAnimationFrame(() =>
        resolve({
          frames: dialog.querySelectorAll("[data-frame]").length,
          longest: Math.max(...[...dialog.querySelectorAll("[data-frame]")].flatMap((frame) => frame.getAnimations().map((a) => Number(a.effect?.getTiming().duration)))),
        }),
      ),
    );
  });
  expect(during.frames).toBe(2);
  expect(during.longest).toBeLessThanOrEqual(300);
  await expect(viewer.locator("[data-frame]")).toHaveCount(1);
  await expect(viewer.locator("[data-frame]")).toHaveCSS("opacity", "1");
});

test("a finger drags the photo along, and a flick turns to the next one", async ({ browser, browserName }) => {
  test.skip(browserName !== "chromium", "touch input is only scriptable in Chromium");
  const context = await browser.newContext({ locale: "tr-TR", viewport: VIEWPORTS.phone, hasTouch: true, isMobile: true });
  const page = await context.newPage();
  await openSection(page);
  await page.locator('.photo-set:not([aria-hidden]) [data-photo="1"]').evaluate((thumb: HTMLElement) => thumb.click());
  const viewer = page.getByRole("dialog", { name: "Fotoğraf" });
  await page.waitForTimeout(700); // opened
  const client = await context.newCDPSession(page);
  const touch = (type: "touchStart" | "touchMove" | "touchEnd", x?: number) => client.send("Input.dispatchTouchEvent", { type, touchPoints: x === undefined ? [] : [{ x, y: 400 }] });
  const shift = () => viewer.locator("[data-frame]").last().evaluate((frame) => new DOMMatrix(getComputedStyle(frame).transform).m41);

  // a short pull, held in place: comes back
  await touch("touchStart", 250);
  for (const x of [235, 220, 205, 195]) await touch("touchMove", x);
  await expect.poll(shift).toBeLessThan(-15);
  await page.waitForTimeout(150);
  await touch("touchEnd");
  await expect(viewer).toContainText("2 / 10");
  await expect.poll(shift).toBe(0);

  await touch("touchStart", 300);
  for (const x of [270, 220, 160, 100]) await touch("touchMove", x);
  await touch("touchEnd");
  await expect(viewer).toContainText("3 / 10");
  await expect.poll(shift).toBe(0);
  await context.close();
});

test("loads no photo before the section comes near", async ({ page }) => {
  const requested: string[] = [];
  page.on("request", (request) => {
    if (new URL(request.url()).pathname.startsWith("/photos/")) requested.push(request.url());
  });
  await page.goto("/tr");
  await page.waitForLoadState("networkidle");
  expect(requested).toEqual([]);
});

test("stands still for visitors who asked for reduced motion", async ({ browser }) => {
  const context = await browser.newContext({ locale: "tr-TR", reducedMotion: "reduce" });
  const page = await context.newPage();
  await goToSection(page);
  expect(await drift(page)).toEqual([0, 0]);
  await expect(page.locator(".photo-set:visible")).toHaveCount(2);
  await expect(page.locator(".photo-pause")).toBeHidden();
  await context.close();
});

test("has no detectable accessibility problems, fits every screen and logs no errors", async ({ page }) => {
  const errors = await collectErrors(page, async () => {
    for (const size of [VIEWPORTS.phone, VIEWPORTS.tablet, VIEWPORTS.wide]) {
      await page.setViewportSize(size);
      await openSection(page);
      expect(await overflowsSideways(page), `${size.width}px`).toBe(false);
    }
    await page.waitForTimeout(1200); // the entrance has to finish: axe reads colours
    const tags = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
    expect((await new AxeBuilder({ page }).include("#photos").withTags(tags).analyze()).violations).toEqual([]);
    await clickAPhoto(page);
    await page.waitForTimeout(700);
    expect((await new AxeBuilder({ page }).include("dialog.photo-viewer").withTags(tags).analyze()).violations).toEqual([]);
  });
  expect(errors).toEqual([]);
});
