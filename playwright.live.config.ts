import { defineConfig, devices } from "@playwright/test";

/* Read-only smoke checks of the live site in Chromium, WebKit (Safari) and Firefox, desktop and phone.
   Nothing is submitted: pages are opened, never sent. LIVE_URL / LIVE_PANEL_URL point them elsewhere
   (e.g. a preview deployment). Run: npm run test:live (needs `npx playwright install chromium webkit firefox`). */

export default defineConfig({
  testDir: "tests/live",
  fullyParallel: true,
  retries: 1,
  timeout: 60_000,
  reporter: [["list"], ["html", { open: "never", outputFolder: "playwright-report-live" }]],
  outputDir: "test-results-live",
  use: {
    baseURL: process.env.LIVE_URL ?? "https://www.mertcanbakir.com",
    locale: "tr-TR",
    timezoneId: "Europe/Istanbul",
    trace: "off",
    screenshot: "only-on-failure",
  },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] } },
    { name: "webkit", use: { ...devices["Desktop Safari"] } },
    { name: "firefox", use: { ...devices["Desktop Firefox"] } },
    { name: "iphone-webkit", use: { ...devices["iPhone 15"] } },
  ],
});
