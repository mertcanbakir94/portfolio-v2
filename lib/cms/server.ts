/* ============================================================
   Entry point for panel pages and server actions: the store for
   this environment, seeded with the site's content on first use.
   It is also the gate: content is only handed to a signed-in
   owner. Layouts do not re-run on client navigation, so a page
   must never rely on the (app) layout's check alone; every page
   reads its data through cms(), which checks again.
   ============================================================ */
import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";
import { getSession } from "@/lib/cms/auth";
import { ensureSeeded } from "@/lib/cms/content";
import { panelPath } from "@/lib/cms/paths";
import { buildSeed } from "@/lib/cms/seed";
import { getStore } from "@/lib/cms/store";
import { withReadCache } from "@/lib/cms/store/read-cache";
import type { CmsStore } from "@/lib/cms/store/types";

let seedCheck: Promise<boolean> | undefined;

/** One store per request: the layout and the page share its reads; any write empties them (read-cache.ts). */
const requestStore = cache((): CmsStore => withReadCache(getStore()));

/**
 * The content store, for a signed-in owner only. Without a session the request is sent to the
 * sign-in screen. Server actions call assertSession() first, so they answer "unauthorized" instead.
 */
export async function cms(): Promise<CmsStore> {
  if (!(await getSession())) redirect(await panelPath("/login"));
  const store = requestStore();
  seedCheck ??= ensureSeeded(store, buildSeed);
  try {
    await seedCheck;
  } catch (error: unknown) {
    seedCheck = undefined; // let the next request try again
    throw error;
  }
  return store;
}
