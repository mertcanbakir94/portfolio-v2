import { expect, test, type Page } from "@playwright/test";

/* The home page contact form sends the message from the site (the test server runs with
   CONTACT_DRY_RUN=1, so it checks and accepts messages but sends no mail). */

const contact = (page: Page) => page.locator("#contact");

async function fill(page: Page, values: { name: string; email: string; subject: string; message: string }) {
  const section = contact(page);
  await section.getByLabel("Adınız").fill(values.name);
  await section.getByLabel("E-posta", { exact: true }).fill(values.email);
  await section.getByLabel("Konu").fill(values.subject);
  await section.getByLabel("Mesaj").fill(values.message);
}

test.describe("contact form", () => {
  test.use({ reducedMotion: "reduce" });

  test("sends a message from the site and thanks the visitor", async ({ page }) => {
    await page.goto("/tr#contact");
    const section = contact(page);
    await fill(page, {
      name: "Test Kullanıcı",
      email: "test@example.test",
      subject: "Portfolyo iletişim testi",
      message: "Merhaba, bu bir iletişim formu testidir: ğüşıöç.",
    });
    let mailtoOpened = false;
    page.on("framenavigated", (frame) => {
      if (frame.url().startsWith("mailto:")) mailtoOpened = true;
    });
    await section.getByRole("button", { name: "Mesajı gönder" }).click();

    // The toast announces the result; the form shows the same thanks in place.
    const toast = page.getByRole("status").filter({ hasText: "Teşekkürler, mesajınız bana ulaştı." });
    await expect(toast).toBeVisible();
    await expect(toast).toContainText("test@example.test");
    // Success is green (--color-live), never the orange accent.
    await expect(toast.locator("span[aria-hidden]").first()).toHaveCSS("background-color", "rgb(62, 224, 137)");
    await expect(section.getByText("Teşekkürler, mesajınız bana ulaştı.")).toBeVisible();
    expect(mailtoOpened).toBe(false);

    await toast.getByRole("button", { name: "Bildirimi kapat" }).click();
    await expect(toast).toHaveCount(0);

    await section.getByRole("button", { name: "Yeni mesaj yaz" }).click();
    await expect(section.getByLabel("Adınız")).toHaveValue("");
    await expect(section.getByLabel("Mesaj")).toHaveValue("");
  });

  test("checks the fields before sending", async ({ page }) => {
    await page.goto("/tr#contact");
    const section = contact(page);
    await section.getByRole("button", { name: "Mesajı gönder" }).click();
    await expect(section.locator("[aria-invalid='true']")).toHaveCount(4);
    await expect(section.getByLabel("Adınız")).toBeFocused();
    await expect(page.getByRole("status").filter({ hasText: "Teşekkürler" })).toHaveCount(0);
  });

  test("speaks English on the English page", async ({ page }) => {
    await page.goto("/en#contact");
    const section = contact(page);
    await section.getByLabel("Your name").fill("Ada Lovelace");
    await section.getByLabel("Email", { exact: true }).fill("ada@example.test");
    await section.getByLabel("Subject").fill("A design role");
    await section.getByLabel("Message").fill("Hello, we would like to talk about a role.");
    await section.getByRole("button", { name: "Send message" }).click();
    const toast = page.getByRole("status").filter({ hasText: "Thanks, your message reached me." });
    await expect(toast).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(toast).toHaveCount(0);
  });

  test("keeps the bot trap out of reach", async ({ page }) => {
    await page.goto("/tr#contact");
    const trap = contact(page).locator("#contact-website");
    await expect(trap).toHaveAttribute("tabindex", "-1");
    const box = await trap.boundingBox();
    expect(box === null || box.x < 0).toBe(true);
  });
});
