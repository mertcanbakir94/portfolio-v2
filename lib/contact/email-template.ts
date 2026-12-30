/* ============================================================
   The e-mail the site owner receives for a contact form message,
   in the site's design language: a dark rounded panel with a big
   tight headline ending in the ember dot, a status chip with the
   green "live" dot, a white card for the message and pill buttons.
   Plain-text copy included. Every visitor value is escaped.
   Table layout and inline styles, so mail clients keep the design;
   Geist loads where clients allow web fonts (Apple Mail, iOS) and
   falls back to the system sans elsewhere.
   ============================================================ */
import type { ContactMessage } from "./message";

export interface ContactEmail {
  subject: string;
  html: string;
  text: string;
}

export interface TemplateContext {
  /** When the message arrived. */
  receivedAt: Date;
  /** Public address of the site, used for the footer link. */
  siteUrl: string;
}

/* Site tokens (app/globals.css). */
const INK = "#0a0a0a";
const INK_3 = "#1c1c1c";
const PAPER = "#f5f5f5";
const PAPER_2 = "#ededed";
const FOG = "#8f8f8f";
const FOG_INK = "#6b6b6b";
const ACCENT = "#ff5a1f";
const LIVE = "#3ee089";
const LINE = "rgba(255,255,255,0.14)";
const LINE_INK = "rgba(10,10,10,0.10)";
/* Single quotes only: the stack sits inside style="…" attributes. */
const FONT = `'Geist', -apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif`;
const MONO = `'Geist Mono', ui-monospace, 'SFMono-Regular', Menlo, monospace`;

export function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function istanbulTime(at: Date): string {
  return new Intl.DateTimeFormat("tr-TR", {
    timeZone: "Europe/Istanbul",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(at);
}

function hostOf(url: string): string {
  try {
    return new URL(url).host.replace(/^www\./, "");
  } catch {
    return url;
  }
}

const LANGUAGE = { tr: "Türkçe sayfa", en: "İngilizce sayfa" } as const;

/** The mail's subject line in the owner's inbox. */
export function contactSubject(message: ContactMessage): string {
  return `Yeni mesaj: ${message.subject} — ${message.name}`;
}

/** A small uppercase label, like the site's eyebrow text. */
function label(text: string, color: string): string {
  return `<p style="margin:0;font-family:${MONO};font-size:11px;line-height:16px;letter-spacing:0.08em;text-transform:uppercase;color:${color};">${text}</p>`;
}

function detail(name: string, value: string, last = false): string {
  const border = last ? "" : `border-bottom:1px solid ${LINE_INK};`;
  return `<tr>
  <td style="padding:14px 0;${border}width:112px;vertical-align:top;">${label(name, FOG_INK)}</td>
  <td style="padding:13px 0;${border}font-family:${FONT};font-size:15px;line-height:22px;color:${INK};font-weight:500;word-break:break-word;">${value}</td>
</tr>`;
}

/** A pill button, as a single-cell table so Outlook keeps its shape. */
function pill(href: string, text: string, dark: boolean): string {
  const bg = dark ? INK : "#ffffff";
  const fg = dark ? "#ffffff" : INK;
  const ring = dark ? INK : LINE_INK;
  return `<table role="presentation" cellpadding="0" cellspacing="0" style="display:inline-table;margin:0 8px 8px 0;"><tr>
  <td style="border-radius:999px;background:${bg};border:1px solid ${ring};">
    <a href="${href}" style="display:inline-block;padding:13px 22px;font-family:${FONT};font-size:14px;line-height:18px;font-weight:500;letter-spacing:-0.01em;color:${fg};text-decoration:none;border-radius:999px;">${text}&nbsp;&nbsp;&#8599;</a>
  </td>
</tr></table>`;
}

export function renderContactEmail(message: ContactMessage, context: TemplateContext): ContactEmail {
  const name = escapeHtml(message.name);
  const email = escapeHtml(message.email);
  const subject = escapeHtml(message.subject);
  const body = escapeHtml(message.message).replaceAll("\n", "<br />");
  const when = istanbulTime(context.receivedAt);
  const site = escapeHtml(hostOf(context.siteUrl));
  const siteUrl = escapeHtml(context.siteUrl);
  const replyHref = escapeHtml(`mailto:${message.email}?subject=${encodeURIComponent(`Re: ${message.subject}`)}`);

  const html = `<!doctype html>
<html lang="tr">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<meta name="color-scheme" content="light only" />
<meta name="supported-color-schemes" content="light only" />
<title>${escapeHtml(contactSubject(message))}</title>
<link href="https://fonts.googleapis.com/css2?family=Geist:wght@400;500;600&amp;family=Geist+Mono:wght@500&amp;display=swap" rel="stylesheet" />
<style>
  @media (max-width: 520px) {
    .frame { padding: 6px !important; }
    .pad { padding-left: 22px !important; padding-right: 22px !important; }
    .display { font-size: 46px !important; line-height: 42px !important; }
  }
</style>
</head>
<body style="margin:0;padding:0;background:${PAPER};-webkit-font-smoothing:antialiased;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">${name}: ${subject}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${PAPER};">
<tr><td align="center" class="frame" style="padding:24px 10px;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;">

    <!-- Dark panel: who wrote, in the hero's voice -->
    <tr><td class="pad" style="background:${INK};border-radius:25px;padding:28px 36px 36px;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
        <td style="font-family:${FONT};font-size:14px;line-height:20px;font-weight:600;letter-spacing:-0.01em;color:#ffffff;">Mert Can Bakır</td>
        <td align="right" style="font-family:${MONO};font-size:11px;line-height:20px;letter-spacing:0.04em;color:${FOG};">${when}</td>
      </tr></table>
      <table role="presentation" cellpadding="0" cellspacing="0" style="margin-top:44px;"><tr>
        <td style="border:1px solid ${LINE};border-radius:999px;padding:6px 12px 6px 10px;font-family:${FONT};font-size:12px;line-height:16px;color:#ffffff;">
          <span style="display:inline-block;width:7px;height:7px;border-radius:50%;background:${LIVE};vertical-align:1px;margin-right:7px;"></span>İletişim formu · ${site}
        </td>
      </tr></table>
      <h1 class="display" style="margin:18px 0 0;font-family:${FONT};font-size:64px;line-height:58px;letter-spacing:-0.02em;font-weight:600;color:#ffffff;">Yeni mesaj<span style="color:${ACCENT};">.</span></h1>
      <p style="margin:18px 0 0;font-family:${FONT};font-size:18px;line-height:24px;letter-spacing:-0.012em;font-weight:500;color:#ffffff;">${name} <span style="color:${FOG};">size sitenizden yazdı.</span></p>
    </td></tr>

    <tr><td style="height:8px;line-height:8px;font-size:0;">&nbsp;</td></tr>

    <!-- White card: the message itself -->
    <tr><td class="pad" style="background:#ffffff;border-radius:25px;padding:32px 36px 28px;">
      ${label("Konu", FOG_INK)}
      <h2 style="margin:8px 0 0;font-family:${FONT};font-size:26px;line-height:30px;letter-spacing:-0.02em;font-weight:600;color:${INK};word-break:break-word;">${subject}</h2>
      <div style="margin-top:22px;background:${PAPER};border-radius:16px;padding:20px 22px;font-family:${FONT};font-size:15px;line-height:24px;color:${INK};word-break:break-word;">${body}</div>
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:14px;">
        ${detail("Gönderen", name)}
        ${detail("E-posta", `<a href="mailto:${email}" style="color:${INK};text-decoration:underline;text-underline-offset:3px;">${email}</a>`)}
        ${detail("Sayfa", LANGUAGE[message.locale], true)}
      </table>
      <div style="margin-top:22px;font-size:0;">
        ${pill(replyHref, `${name} kişisine yanıtla`, true)}${pill(siteUrl, "Siteyi aç", false)}
      </div>
    </td></tr>

    <tr><td style="height:8px;line-height:8px;font-size:0;">&nbsp;</td></tr>

    <!-- Small dark strip: how replies work -->
    <tr><td class="pad" style="background:${INK_3};border-radius:25px;padding:18px 36px;font-family:${FONT};font-size:13px;line-height:20px;color:${FOG};">
      Bu e-postayı yanıtlarsanız yanıtınız doğrudan <span style="color:#ffffff;">${email}</span> adresine gider.
    </td></tr>

    <tr><td align="center" style="padding:20px 16px 4px;font-family:${FONT};font-size:12px;line-height:18px;color:${FOG_INK};">
      <a href="${siteUrl}" style="color:${FOG_INK};text-decoration:underline;text-underline-offset:3px;">${site}</a> iletişim formundan otomatik gönderildi.
    </td></tr>
  </table>
</td></tr>
</table>
</body>
</html>`;

  const text = [
    `Yeni mesaj. ${message.name} size sitenizden yazdı. (${when})`,
    "",
    `Konu: ${message.subject}`,
    "",
    message.message,
    "",
    "—",
    `Gönderen: ${message.name}`,
    `E-posta: ${message.email}`,
    `Sayfa: ${LANGUAGE[message.locale]}`,
    "",
    `Yanıtlarsanız yanıtınız doğrudan ${message.email} adresine gider.`,
    `${hostOf(context.siteUrl)} iletişim formundan otomatik gönderildi.`,
  ].join("\n");

  return { subject: contactSubject(message), html, text };
}
