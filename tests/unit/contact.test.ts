import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { contactSubject, escapeHtml, renderContactEmail } from "@/lib/contact/email-template";
import { CONTACT_LIMITS, parseContactMessage, type ContactMessage } from "@/lib/contact/message";
import { DEFAULT_FROM, RESEND_ENDPOINT, mailSetup, sendContactEmail } from "@/lib/contact/send";

vi.mock("next/headers", () => ({
  headers: async () => new Headers({ "x-forwarded-for": "203.0.113.7, 10.0.0.1" }),
}));
vi.mock("@/lib/site-content/server", () => ({
  getSiteContent: async () => ({ site: { email: "owner@example.test", url: "https://www.example.test" } }),
}));

const VALID = {
  name: "Ada Lovelace",
  email: "ada@example.test",
  subject: "Senior product designer role",
  message: "Hello,\nwe would like to talk about a role.",
  locale: "en",
};

const MESSAGE: ContactMessage = { ...VALID, locale: "en" } as ContactMessage;

describe("parseContactMessage", () => {
  test("accepts a valid message and keeps line breaks in the body", () => {
    const result = parseContactMessage(VALID);
    expect(result).toEqual({ ok: true, message: { ...VALID, locale: "en" } });
  });

  test("trims, folds header fields to one line and strips control characters", () => {
    const result = parseContactMessage({
      name: "  Ada\nLovelace  ",
      email: " ada@example.test ",
      subject: "Hi\r\nBcc: someone@example.test",
      message: "Line one\r\nLine\u0007 two",
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.message.name).toBe("Ada Lovelace");
    expect(result.message.email).toBe("ada@example.test");
    expect(result.message.subject).toBe("Hi Bcc: someone@example.test");
    expect(result.message.message).toBe("Line one\nLine two");
  });

  test("falls back to Turkish for an unknown locale", () => {
    const result = parseContactMessage({ ...VALID, locale: "de" });
    expect(result.ok && result.message.locale).toBe("tr");
  });

  test("names every broken field", () => {
    expect(parseContactMessage({})).toEqual({ ok: false, fields: ["name", "email", "subject", "message"] });
    expect(parseContactMessage(null)).toEqual({ ok: false, fields: ["name", "email", "subject", "message"] });
    expect(parseContactMessage({ ...VALID, email: "ada@example" })).toEqual({ ok: false, fields: ["email"] });
  });

  test("enforces the length limits", () => {
    const long = (n: number) => "a".repeat(n);
    expect(parseContactMessage({ ...VALID, message: long(CONTACT_LIMITS.messageMax + 1) })).toEqual({ ok: false, fields: ["message"] });
    expect(parseContactMessage({ ...VALID, message: long(CONTACT_LIMITS.messageMax) }).ok).toBe(true);
    expect(parseContactMessage({ ...VALID, subject: long(CONTACT_LIMITS.subjectMax + 1) })).toEqual({ ok: false, fields: ["subject"] });
    expect(parseContactMessage({ ...VALID, name: long(CONTACT_LIMITS.nameMax + 1) })).toEqual({ ok: false, fields: ["name"] });
    expect(parseContactMessage({ ...VALID, message: "too short" })).toEqual({ ok: false, fields: ["message"] });
  });

  test("ignores values that are not strings", () => {
    expect(parseContactMessage({ ...VALID, name: 42 })).toEqual({ ok: false, fields: ["name"] });
  });
});

describe("renderContactEmail", () => {
  const context = { receivedAt: new Date("2026-12-09T14:40:00Z"), siteUrl: "https://www.mertcanbakir.com" };

  test("puts subject and sender in the inbox subject line", () => {
    expect(contactSubject(MESSAGE)).toBe("Yeni mesaj: Senior product designer role — Ada Lovelace");
    expect(renderContactEmail(MESSAGE, context).subject).toBe(contactSubject(MESSAGE));
  });

  test("shows every field, the Istanbul time and a reply button", () => {
    const { html, text } = renderContactEmail(MESSAGE, context);
    expect(html).toContain("Ada Lovelace");
    expect(html).toContain("ada@example.test");
    expect(html).toContain("İngilizce sayfa");
    expect(html).toContain("09.12.2026 17:40");
    expect(html).toContain("Hello,<br />we would like to talk about a role.");
    expect(html).toContain(`href="mailto:ada@example.test?subject=Re%3A%20Senior%20product%20designer%20role"`);
    expect(html).toContain("mertcanbakir.com");
    expect(text).toContain("Gönderen: Ada Lovelace");
    expect(text).toContain("E-posta: ada@example.test");
    expect(text).toContain("Hello,\nwe would like to talk about a role.");
  });

  test("escapes everything the visitor typed", () => {
    const hostile: ContactMessage = {
      ...MESSAGE,
      name: `<img src=x onerror="alert(1)">`,
      subject: `<script>alert('x')</script>`,
      message: `<a href="javascript:alert(1)">click</a> & more`,
    };
    const { html } = renderContactEmail(hostile, context);
    expect(html).not.toContain("<script>");
    expect(html).not.toContain("<img src=x");
    expect(html).not.toContain(`<a href="javascript:`);
    expect(html).toContain("&lt;script&gt;alert(&#39;x&#39;)&lt;/script&gt;");
    expect(html).toContain("&amp; more");
  });

  test("escapeHtml covers the five special characters", () => {
    expect(escapeHtml(`<>&"'`)).toBe("&lt;&gt;&amp;&quot;&#39;");
  });

  test("labels a Turkish page", () => {
    expect(renderContactEmail({ ...MESSAGE, locale: "tr" }, context).html).toContain("Türkçe sayfa");
  });
});

describe("mailSetup", () => {
  test("is off without an API key", () => {
    expect(mailSetup("owner@example.test", {})).toEqual({ mode: "off" });
  });

  test("sends to the site e-mail from Resend's test sender by default", () => {
    expect(mailSetup("owner@example.test", { RESEND_API_KEY: " key " })).toEqual({
      mode: "send",
      config: { apiKey: "key", to: "owner@example.test", from: DEFAULT_FROM },
    });
  });

  test("uses the configured inbox and sender", () => {
    const setup = mailSetup("owner@example.test", { RESEND_API_KEY: "key", CONTACT_TO_EMAIL: "inbox@example.test", CONTACT_FROM_EMAIL: "Site <hi@example.test>" });
    expect(setup).toEqual({ mode: "send", config: { apiKey: "key", to: "inbox@example.test", from: "Site <hi@example.test>" } });
  });

  test("dry run wins, for tests", () => {
    expect(mailSetup("owner@example.test", { CONTACT_DRY_RUN: "1", RESEND_API_KEY: "key" })).toEqual({ mode: "dryRun" });
  });
});

describe("sendContactEmail", () => {
  const config = { apiKey: "re_test", to: "owner@example.test", from: DEFAULT_FROM };
  const mail = { subject: "Yeni mesaj: Hi — Ada", html: "<p>Hi</p>", text: "Hi" };

  test("posts the mail to Resend with the visitor as reply-to", async () => {
    const fetcher = vi.fn(async () => new Response(JSON.stringify({ id: "email_1" }), { status: 200 }));
    const result = await sendContactEmail(config, mail, "ada@example.test", fetcher as unknown as typeof fetch);
    expect(result).toEqual({ ok: true, id: "email_1" });
    const [url, init] = fetcher.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe(RESEND_ENDPOINT);
    expect((init.headers as Record<string, string>).Authorization).toBe("Bearer re_test");
    expect(JSON.parse(String(init.body))).toEqual({
      from: DEFAULT_FROM,
      to: ["owner@example.test"],
      reply_to: "ada@example.test",
      subject: mail.subject,
      html: mail.html,
      text: mail.text,
    });
  });

  test("reports Resend's error message", async () => {
    const fetcher = vi.fn(async () => new Response(JSON.stringify({ name: "validation_error", message: "Invalid `to` field" }), { status: 422 }));
    expect(await sendContactEmail(config, mail, "a@b.test", fetcher as unknown as typeof fetch)).toEqual({ ok: false, status: 422, error: "Invalid `to` field" });
  });

  test("never throws when the network fails", async () => {
    const fetcher = vi.fn(async () => {
      throw new Error("offline");
    });
    expect(await sendContactEmail(config, mail, "a@b.test", fetcher as unknown as typeof fetch)).toEqual({ ok: false, status: 0, error: "offline" });
  });
});

describe("sendContactAction", () => {
  const original = { ...process.env };

  beforeEach(() => {
    vi.resetModules();
    delete process.env.SUPABASE_URL;
    delete process.env.CONTACT_DRY_RUN;
    delete process.env.RESEND_API_KEY;
    delete process.env.CONTACT_TO_EMAIL;
    delete process.env.CONTACT_FROM_EMAIL;
  });

  afterEach(() => {
    process.env = { ...original };
    vi.unstubAllGlobals();
  });

  async function action() {
    return (await import("@/app/[locale]/contact-actions")).sendContactAction;
  }

  test("drops a bot that filled the hidden field without sending", async () => {
    const fetcher = vi.fn();
    vi.stubGlobal("fetch", fetcher);
    process.env.RESEND_API_KEY = "re_test";
    const send = await action();
    expect(await send({ ...VALID, website: "https://spam.example" })).toEqual({ ok: true });
    expect(fetcher).not.toHaveBeenCalled();
  });

  test("returns the broken fields", async () => {
    const send = await action();
    expect(await send({ ...VALID, email: "nope" })).toEqual({ ok: false, reason: "invalid", fields: ["email"] });
  });

  test("is unavailable when mail is not configured", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const send = await action();
    expect(await send(VALID)).toEqual({ ok: false, reason: "unavailable" });
  });

  test("sends through Resend to the site e-mail", async () => {
    const fetcher = vi.fn(async () => new Response(JSON.stringify({ id: "email_2" }), { status: 200 }));
    vi.stubGlobal("fetch", fetcher);
    process.env.RESEND_API_KEY = "re_test";
    const send = await action();
    expect(await send(VALID)).toEqual({ ok: true });
    const body = JSON.parse(String((fetcher.mock.calls[0] as unknown as [string, RequestInit])[1].body));
    expect(body.to).toEqual(["owner@example.test"]);
    expect(body.reply_to).toBe("ada@example.test");
    expect(body.subject).toBe("Yeni mesaj: Senior product designer role — Ada Lovelace");
  });

  test("is unavailable when Resend refuses", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ message: "Forbidden" }), { status: 403 })));
    process.env.RESEND_API_KEY = "re_test";
    const send = await action();
    expect(await send(VALID)).toEqual({ ok: false, reason: "unavailable" });
  });

  test("limits one visitor to five messages an hour", async () => {
    process.env.CONTACT_DRY_RUN = "1";
    const send = await action();
    for (let i = 0; i < 5; i += 1) expect(await send(VALID)).toEqual({ ok: true });
    const sixth = await send(VALID);
    expect(sixth.ok).toBe(false);
    expect(!sixth.ok && sixth.reason).toBe("rateLimited");
    expect(!sixth.ok && sixth.reason === "rateLimited" && sixth.retryAfterMinutes).toBeGreaterThan(50);
  });
});
