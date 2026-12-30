import { expect, test, type Page } from "@playwright/test";
import { PANEL, signIn } from "./helpers";

/* Zooming is off on phones, on the site and in the panel (lib/viewport.ts). */
test.use({ hasTouch: true, viewport: { width: 390, height: 844 } });

/** Elements that would still allow a pinch. All are checked: Safari ignores the ancestors of a box that scrolls or clips. */
function zoomable(page: Page): Promise<string[]> {
  return page.evaluate(() =>
    [document.documentElement, ...document.body.querySelectorAll("*")]
      .filter((el) => /auto|manipulation|pinch-zoom/.test(getComputedStyle(el).touchAction))
      .map((el) => `${el.tagName} ${el.getAttribute("class") ?? ""}`),
  );
}

async function expectLocked(page: Page): Promise<void> {
  const meta = page.locator('meta[name="viewport"]');
  await expect(meta).toHaveCount(1);
  await expect(meta).toHaveAttribute("content", /maximum-scale=1, user-scalable=no/);
  // Safari's pinch event is cancelled; retried until the page has come to life.
  await expect
    .poll(() => page.evaluate(() => !document.body.dispatchEvent(new Event("gesturestart", { bubbles: true, cancelable: true }))))
    .toBe(true);
  expect(await zoomable(page)).toEqual([]);
}

for (const path of ["/tr", "/en/work/swipix", `${PANEL}/login`]) {
  test(`${path} cannot be zoomed by touch`, async ({ page }) => {
    await page.goto(path);
    await expectLocked(page);
  });
}

test("the signed-in panel cannot be zoomed by touch", async ({ page }) => {
  await signIn(page);
  await expectLocked(page);
});

/* No test browser zooms the way an iPhone does, so the scale is faked; what the page does about it is real. */
for (const path of ["/tr", `${PANEL}/login`]) {
  test(`${path} goes back to its own size when it was zoomed all the same`, async ({ page }) => {
    await page.goto(path);
    await expectLocked(page);
    const own = await page.locator('meta[name="viewport"]').getAttribute("content");

    const zoomed = await page.evaluate(() => {
      const seen: string[] = [];
      Object.assign(window, { seenViewports: seen });
      const content = Object.getOwnPropertyDescriptor(HTMLMetaElement.prototype, "content")!;
      Object.defineProperty(document.querySelector('meta[name="viewport"]')!, "content", {
        get() { return content.get!.call(this); },
        set(value: string) { seen.push(value); content.set!.call(this, value); },
      });
      Object.defineProperty(window.visualViewport, "scale", { configurable: true, value: 2 });
      window.visualViewport!.dispatchEvent(new Event("resize"));
      const pinch = new Event("gesturestart", { bubbles: true, cancelable: true });
      return { pinchAllowed: document.body.dispatchEvent(pinch), touchAction: getComputedStyle(document.body).touchAction };
    });
    expect(zoomed).toEqual({ pinchAllowed: true, touchAction: "manipulation" }); // the fingers can undo it meanwhile

    const steps = ["width=device-width, minimum-scale=2, maximum-scale=2", own];
    const seen = () => page.evaluate(() => (window as unknown as { seenViewports: string[] }).seenViewports);
    await expect.poll(async () => (await seen()).slice(0, 2)).toEqual(steps);
    await expect.poll(async () => (await seen()).slice(2, 4)).toEqual(steps); // still zoomed: it asks again

    const lift = (fingers: number) =>
      page.evaluate((count) => {
        const event = new Event(count > 0 ? "touchstart" : "touchend", { bubbles: true, cancelable: true });
        Object.defineProperty(event, "touches", { value: Array.from({ length: count }) });
        document.body.dispatchEvent(event);
      }, fingers);
    await lift(2);
    const whileDown = (await seen()).length;
    await page.waitForTimeout(900);
    expect((await seen()).length).toBe(whileDown); // never under the fingers
    await lift(0);
    await expect.poll(async () => (await seen()).length).toBeGreaterThan(whileDown);

    await page.evaluate(() => {
      Object.defineProperty(window.visualViewport, "scale", { configurable: true, value: 1 });
      window.visualViewport!.dispatchEvent(new Event("resize"));
    });
    await expectLocked(page);
  });
}
