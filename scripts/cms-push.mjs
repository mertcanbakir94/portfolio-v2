#!/usr/bin/env node
/* ============================================================
   Copies the local panel content (.data/cms) to the live Supabase
   project, once, when the panel goes live.

     npm run cms:push            → refuses if the live store already has content
     npm run cms:push -- --force → overwrites documents with the same id

   Reads the Supabase settings from .env.supabase.local.
   ============================================================ */
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const DATA = path.join(ROOT, ".data", "cms");
const COLLECTIONS = ["projects", "roles", "singletons", "media", "activity", "releases"];

function readEnv(file) {
  if (!existsSync(file)) throw new Error(`${path.basename(file)} is missing.`);
  return Object.fromEntries(
    readFileSync(file, "utf8")
      .split("\n")
      .filter((line) => line.includes("=") && !line.startsWith("#"))
      .map((line) => [line.slice(0, line.indexOf("=")), line.slice(line.indexOf("=") + 1).trim()]),
  );
}

const env = readEnv(path.join(ROOT, ".env.supabase.local"));

async function rpc(fn, args) {
  const response = await fetch(`${env.SUPABASE_URL}/rest/v1/rpc/${fn}`, {
    method: "POST",
    headers: { apikey: env.SUPABASE_SECRET_KEY || env.SUPABASE_PUBLISHABLE_KEY, "Content-Type": "application/json" },
    body: JSON.stringify({ p_token: env.CMS_SERVER_TOKEN, ...args }),
  });
  const text = await response.text();
  if (!response.ok) throw new Error(`${fn}: ${response.status} ${text.slice(0, 200)}`);
  return text ? JSON.parse(text) : null;
}

function localDocs(collection) {
  const file = path.join(DATA, `${collection}.json`);
  if (!existsSync(file)) return [];
  return JSON.parse(readFileSync(file, "utf8")).sort((a, b) => a.position - b.position);
}

function localFiles(dir = path.join(DATA, "files"), prefix = "") {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).flatMap((name) => {
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) return localFiles(full, `${prefix}${name}/`);
    return name.endsWith(".type") ? [] : [{ key: `${prefix}${name}`, full }];
  });
}

async function main() {
  const force = process.argv.includes("--force");
  const existing = await rpc("cms_list", { p_collection: "singletons" });
  if (existing.length > 0 && !force) {
    throw new Error("The live store already has content. Nothing was copied. Use --force to overwrite.");
  }
  for (const collection of COLLECTIONS) {
    const docs = localDocs(collection);
    for (const doc of docs) await rpc("cms_put", { p_collection: collection, p_id: doc.id, p_data: doc.data, p_position: null });
    process.stdout.write(`${collection}: ${docs.length}\n`);
  }
  const files = localFiles();
  for (const file of files) {
    const contentType = readFileSync(`${file.full}.type`, "utf8").trim();
    await rpc("cms_file_put", { p_key: file.key, p_content_type: contentType, p_base64: readFileSync(file.full).toString("base64") });
  }
  process.stdout.write(`files: ${files.length}\n`);
}

main().catch((error) => {
  process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
  process.exitCode = 1;
});
