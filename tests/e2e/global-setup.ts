import { rm } from "node:fs/promises";
import path from "node:path";

/** Start every run from the seed: remove the test content store (never the dev store in .data/cms). */
export default async function globalSetup(): Promise<void> {
  const testData = path.join(process.cwd(), ".data", "e2e");
  // A reused server has already read the store; wiping it under the server would leave it empty.
  if (process.env.E2E_REUSE_SERVER !== "1") await rm(testData, { recursive: true, force: true });
  if (!process.env.PANEL_E2E_EMAIL || !process.env.PANEL_E2E_PASSWORD) {
    throw new Error("PANEL_E2E_EMAIL / PANEL_E2E_PASSWORD are missing. Run `npm run panel:setup` to create .env.test.local.");
  }
}
