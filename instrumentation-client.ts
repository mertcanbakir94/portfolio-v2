/* ============================================================
   Vercel BotID: the browser attaches its bot-detection headers
   to POSTs on these paths, and the server actions behind them
   ask for the verdict (lib/bot-check.ts). Server actions post to
   the page they run on, so the paths are pages, not endpoints:
   the home page (contact form, case-study unlocks), the case-study
   pages (unlocks) and the panel's sign-in page.
   The challenge script loads from this origin, so the CSP needs
   no new source (strict-dynamic trusts what this nonce'd bundle adds).
   Only on Vercel builds (BOTID_ENABLED, next.config.ts): elsewhere the
   script is not served and the protected forms would fail.
   ============================================================ */
import { initBotId } from "botid/client/core";

if (process.env.BOTID_ENABLED === "1") {
  initBotId({
    protect: [
      { path: "/en", method: "POST" },
      { path: "/tr", method: "POST" },
      { path: "/en/work/*", method: "POST" },
      { path: "/tr/work/*", method: "POST" },
      // Panel sign-in: "/login" on the panel host, "/panel/login" where the panel lives under /panel
      { path: "/login", method: "POST" },
      { path: "/panel/login", method: "POST" },
    ],
  });
}
