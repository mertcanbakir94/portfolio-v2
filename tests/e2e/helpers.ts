import { expect, type Locator, type Page } from "@playwright/test";

/** The panel's path on localhost (on panel.<host> it is served from the root). */
export const PANEL = "/panel";

/** Axe asks for zoom; it is off on purpose (lib/viewport.ts). */
export const ZOOM_RULES = ["meta-viewport", "meta-viewport-large"];

export const VIEWPORTS = {
  phone: { width: 375, height: 812 },
  tablet: { width: 768, height: 1024 },
  laptop: { width: 1024, height: 768 },
  desktop: { width: 1440, height: 900 },
  wide: { width: 1920, height: 1080 },
} as const;

export function credentials(): { email: string; password: string } {
  const email = process.env.PANEL_E2E_EMAIL;
  const password = process.env.PANEL_E2E_PASSWORD;
  if (!email || !password) throw new Error("Test credentials are missing (.env.test.local).");
  return { email, password };
}

export async function fillSignIn(page: Page, email: string, password: string): Promise<void> {
  // By field name: the visible labels carry a required mark, and "Şifre" also starts other control names.
  await page.locator('input[name="email"]').fill(email);
  await page.locator('input[name="password"]').fill(password);
  await page.getByRole("button", { name: "Giriş yap" }).click();
}

/** Sign in as the owner and wait for the overview. */
export async function signIn(page: Page): Promise<void> {
  const { email, password } = credentials();
  await page.goto(`${PANEL}/login`);
  await fillSignIn(page, email, password);
  await expect(page.getByRole("heading", { level: 1, name: "Genel bakış" })).toBeVisible();
}

/** The key that moves focus to the next link or button. Safari (and Playwright's WebKit) stops only on
    form fields with Tab unless "Press Tab to highlight each item" is on; Option+Tab reaches everything. */
export function tabKey(browserName: string, backwards = false): string {
  const key = browserName === "webkit" ? "Alt+Tab" : "Tab";
  return backwards ? `Shift+${key}` : key;
}

/** True when the page is wider than the viewport (something overflows sideways). */
export async function overflowsSideways(page: Page): Promise<boolean> {
  return page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);
}

/** Console errors and failed requests seen while `run` executes. */
export async function collectErrors(page: Page, run: () => Promise<void>): Promise<string[]> {
  const errors: string[] = [];
  const onConsole = (message: { type: () => string; text: () => string }): void => {
    if (message.type() === "error") errors.push(message.text());
  };
  const onPageError = (error: Error): void => {
    errors.push(error.message);
  };
  page.on("console", onConsole);
  page.on("pageerror", onPageError);
  try {
    await run();
  } finally {
    page.off("console", onConsole);
    page.off("pageerror", onPageError);
  }
  return errors;
}

/**
 * Wait for the refresh a saved change starts (router.refresh after the toast) before leaving the page.
 * Firefox aborts a reload or goto made while that request is still open (NS_BINDING_ABORTED).
 */
export async function settle(page: Page): Promise<void> {
  await page.waitForLoadState("networkidle");
}

/** Reload once the page is settled (see `settle`): every reload in these tests follows a save or an action. */
export async function reload(page: Page): Promise<void> {
  await settle(page);
  await page.reload();
}

/** Go to a panel or site address once the page is settled (see `settle`): many visits follow a save or an action. */
export async function visit(page: Page, url: string): Promise<void> {
  await settle(page);
  await page.goto(url);
}

/**
 * Publish every waiting change from the overview. Done once the sidebar says so: that card changes with the refresh
 * after the publish, so the page can be left at once. The message alone comes before it, and leaving then aborts in Firefox.
 */
export async function publishAll(page: Page): Promise<void> {
  await visit(page, PANEL);
  const sidebar = page.getByRole("complementary");
  await sidebar.getByRole("button", { name: "Yayınla", exact: true }).click();
  await expect(page.getByText(/değişiklik yayınlandı\./)).toBeVisible();
  await expect(sidebar.getByRole("region", { name: "Site güncel" })).toBeVisible();
  await settle(page);
}

/** Replace a field's text right after the page opened. While the page is still coming to life, React can drop the selection, and the new text then lands beside the old one. */
export async function refill(field: Locator, text: string): Promise<void> {
  await expect(async () => {
    await field.fill(text);
    await expect(field).toHaveValue(text, { timeout: 500 });
  }).toPass({ timeout: 10_000 });
}
