import { expect, test } from "@playwright/test";

/* Pages built for development only (example content) must not open on the production build the E2E suite runs. */

for (const path of ["/tr/work/section-templates", "/tr/work/template"]) {
  test(`${path} is not served in production`, async ({ page }) => {
    const response = await page.goto(path);
    expect(response?.status()).toBe(404);
    await expect(page.getByRole("heading", { name: /Bölüm şablonları|Proje adı/ })).toHaveCount(0);
  });
}
