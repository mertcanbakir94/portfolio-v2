import "server-only";
import { headers } from "next/headers";
import { PANEL_BASE_HEADER, PANEL_PATH, joinPanelPath } from "@/lib/cms/routing";

/** URL prefix of the panel for this request: "" on the panel host, "/panel" elsewhere (set by proxy.ts). */
export async function panelBase(): Promise<string> {
  const requestHeaders = await headers();
  return requestHeaders.get(PANEL_BASE_HEADER) ?? PANEL_PATH;
}

/** A panel-relative path ("/projects") as a URL for this request. */
export async function panelPath(path: string): Promise<string> {
  return joinPanelPath(await panelBase(), path);
}
