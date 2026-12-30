"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { signIn } from "@/lib/cms/auth";
import { panelPath } from "@/lib/cms/paths";
import { isBot } from "@/lib/bot-check";

const MS_PER_MINUTE = 60_000;

const credentialsSchema = z.object({
  email: z.email().max(200),
  password: z.string().min(1).max(200),
  remember: z.boolean(),
});

export interface LoginState {
  error?: "invalid" | "rateLimited" | "notConfigured" | "missing";
  /** Minutes to wait, when rate limited. */
  minutes?: number;
  /** The email as typed, so the field keeps its value after a failed attempt. */
  email?: string;
}

export async function signInAction(_previous: LoginState, formData: FormData): Promise<LoginState> {
  const email = String(formData.get("email") ?? "");
  const parsed = credentialsSchema.safeParse({ email: email.trim(), password: String(formData.get("password") ?? ""), remember: formData.get("remember") === "on" });
  if (!parsed.success) return { error: "missing", email };
  // Recognised bots get the ordinary "wrong password" answer without a password check or a count against the limits.
  if (await isBot()) return { error: "invalid", email };

  const outcome = await signIn(parsed.data.email, parsed.data.password, parsed.data.remember);
  if (!outcome.ok) {
    return { error: outcome.reason, email, minutes: outcome.retryAfterMs ? Math.max(1, Math.ceil(outcome.retryAfterMs / MS_PER_MINUTE)) : undefined };
  }
  redirect(await panelPath("/"));
}
