import { randomBytes, scryptSync } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { defineConfig, devices } from "@playwright/test";

/* Browser tests for the content panel. They run against a production build on its own port,
   with its own build folder and its own data folder (.data/e2e), so neither the dev server nor
   the panel's local content is touched. Credentials come from .env.test.local (npm run panel:setup). */

const PORT = 3210;
// Playwright loads this file as CommonJS, so no import.meta: tests are always started from the project root.
const ROOT = process.cwd();

function loadEnvFile(file: string): void {
  const full = path.join(ROOT, file);
  if (!existsSync(full)) return;
  for (const line of readFileSync(full, "utf8").split("\n")) {
    const separator = line.indexOf("=");
    if (separator <= 0 || line.startsWith("#")) continue;
    const key = line.slice(0, separator).trim();
    process.env[key] ??= line.slice(separator + 1).trim();
  }
}

loadEnvFile(".env.test.local");

/**
 * Sign-in settings for the test server only: the account from .env.test.local with a hash made here
 * and a throwaway session secret. The tests therefore keep working when the owner changes the real
 * panel password in .env.local (process env wins over .env files in Next).
 */
function testAuthEnv(): Record<string, string> {
  const email = process.env.PANEL_E2E_EMAIL;
  const password = process.env.PANEL_E2E_PASSWORD;
  if (!email || !password) return {};
  const salt = randomBytes(16);
  return {
    PANEL_ADMIN_EMAIL: email,
    PANEL_ADMIN_PASSWORD_HASH: `scrypt:${salt.toString("hex")}:${scryptSync(password, salt, 64).toString("hex")}`,
    PANEL_SESSION_SECRET: randomBytes(48).toString("base64url"),
  };
}

export default defineConfig({
  testDir: "tests/e2e",
  testMatch: /.*\.spec\.ts/,
  globalSetup: "./tests/e2e/global-setup.ts",
  // One worker: the specs share one content store and the sign-in limiter.
  fullyParallel: false,
  workers: 1,
  // On CI one retry: a shared runner can crash a browser tab mid-test (Firefox "Page crashed" under axe,
  // 2026-12-10). A test that fails twice still fails the run; one that passes on retry is listed as flaky.
  retries: process.env.CI ? 1 : 0,
  timeout: 45_000,
  expect: { timeout: 10_000 },
  // On GitHub Actions failures are also marked on the changed lines of the pull request.
  reporter: process.env.CI ? [["list"], ["github"]] : [["list"]],
  outputDir: "test-results",
  use: {
    baseURL: `http://localhost:${PORT}`,
    locale: "tr-TR",
    timezoneId: "Europe/Istanbul",
    viewport: { width: 1440, height: 900 },
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  /* One browser per run (npm run test:e2e, test:e2e:webkit, test:e2e:firefox): each run starts from the
     seed, and the specs share one content store. WebKit and Firefox need `npx playwright install webkit firefox`. */
  projects: [
    // The installed Chrome: no browser download needed.
    { name: "chromium", use: { browserName: "chromium", channel: "chrome" } },
    { name: "webkit", use: { ...devices["Desktop Safari"], viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 } },
    { name: "firefox", use: { ...devices["Desktop Firefox"], viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 } },
  ],
  webServer: {
    // Empty the test store before the build: the server starts before globalSetup, and the build
    // prerenders pages (the sitemap among them) from whatever an earlier run left in it.
    command: `node -e "require('node:fs').rmSync('.data/e2e',{recursive:true,force:true})" && npx next build && npx next start -p ${PORT}`,
    url: `http://localhost:${PORT}/panel/login`,
    timeout: 300_000,
    // E2E_REUSE_SERVER=1: use a server that is already running on the port (start it with the env below).
    reuseExistingServer: process.env.E2E_REUSE_SERVER === "1",
    env: {
      NEXT_DIST_DIR: ".next-e2e",
      CMS_DATA_DIR: path.join(ROOT, ".data", "e2e"),
      // Lets the tests open /panel on localhost in a production build (see lib/cms/routing.ts).
      PANEL_ALLOW_PATH: "1",
      // Plain http://localhost: no Secure cookies or https upgrade, or Safari signs out and loses CSS (lib/https-only.ts).
      E2E_PLAIN_HTTP: "1",
      // The contact form checks and rate-limits messages but sends no mail (see lib/contact/send.ts).
      CONTACT_DRY_RUN: "1",
      ...testAuthEnv(),
    },
  },
});
