/* ============================================================
   Whether a request to one of the public server actions comes
   from a bot, by Vercel BotID (paths in instrumentation-client.ts).
   Only on Vercel: elsewhere (development, the browser tests on a
   local production build) there is no BotID service to ask.
   Fails open: if the check itself breaks, the visitor is treated
   as a person and the rate limits still apply.
   ============================================================ */
import "server-only";
import { checkBotId } from "botid/server";

type Env = Record<string, string | undefined>;

export async function isBot(env: Env = process.env, check: typeof checkBotId = checkBotId): Promise<boolean> {
  if (env.VERCEL !== "1") return false;
  try {
    const verdict = await check();
    return verdict.isBot;
  } catch (error: unknown) {
    console.error("[bot-check] BotID check failed; treating the request as a person", error);
    return false;
  }
}
