import "server-only";
import { dataDir, supabaseConfig } from "@/lib/cms/env";
import { PANEL_PATH } from "@/lib/cms/routing";
import { FileCache, withFileCache } from "./file-cache";
import { FileStore } from "./file-store";
import { SupabaseStore } from "./supabase-store";
import type { CmsStore } from "./types";

/** URL of an uploaded file (local or in Supabase); served by app/panel/media/file/[...key]/route.ts. */
export function localFileUrl(key: string): string {
  return `${PANEL_PATH}/media/file/${key}`;
}

let localStore: FileStore | undefined;
/** Shared by every request this server instance answers. */
const fileCache = new FileCache();

/** The store for this environment: Supabase when its keys are set, local files otherwise. */
export function getStore(): CmsStore {
  const supabase = supabaseConfig();
  if (supabase) return withFileCache(new SupabaseStore(supabase, localFileUrl), fileCache);
  localStore ??= new FileStore(dataDir(), localFileUrl);
  return localStore;
}
