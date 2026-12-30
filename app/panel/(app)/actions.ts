"use server";

import { revalidatePath, updateTag } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { assertSession, signOut } from "@/lib/cms/auth";
import { PANEL_LANG_COOKIE, PANEL_THEME_COOKIE, PREFERENCE_MAX_AGE_SECONDS, isPanelLang, isPanelTheme } from "@/lib/cms/i18n";
import { panelPath } from "@/lib/cms/paths";
import { fail, ok, toResult, type ActionResult } from "@/lib/cms/result";
import { cms } from "@/lib/cms/server";
import { publish } from "@/lib/cms/services/publish";
import { httpsOnly } from "@/lib/https-only";
import { SITE_CONTENT_TAG } from "@/lib/site-content/cache-tag";

async function setPreference(name: string, value: string): Promise<void> {
  const jar = await cookies();
  jar.set(name, value, { path: "/", sameSite: "lax", maxAge: PREFERENCE_MAX_AGE_SECONDS, secure: httpsOnly() });
}

/** Panel language (TR / EN). A display preference, so it also works on the sign-in screen. */
export async function setPanelLangAction(lang: unknown): Promise<ActionResult> {
  if (!isPanelLang(lang)) return fail("validation");
  await setPreference(PANEL_LANG_COOKIE, lang);
  return ok(null);
}

export async function setPanelThemeAction(theme: unknown): Promise<ActionResult> {
  if (!isPanelTheme(theme)) return fail("validation");
  await setPreference(PANEL_THEME_COOKIE, theme);
  return ok(null);
}

export async function signOutAction(): Promise<never> {
  await signOut();
  redirect(await panelPath("/login"));
}

export interface PublishOutcome {
  changeCount: number;
  publishedAt: string;
}

export async function publishAction(): Promise<ActionResult<PublishOutcome>> {
  return toResult(async () => {
    await assertSession();
    const release = await publish(await cms());
    updateTag(SITE_CONTENT_TAG);
    revalidatePath("/", "layout"); // the public site reads the release: rebuild its cached pages
    return { changeCount: release.changeCount, publishedAt: release.publishedAt };
  });
}
