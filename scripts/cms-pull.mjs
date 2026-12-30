#!/usr/bin/env node
/* ============================================================
   Copies the live Supabase content into the local panel store
   (.data/cms), so the local site shows exactly what is live.
   The other half of cms-push.mjs; run it before local work:

     npm run cms:pull

   The previous local store is kept in .data/cms-backup-<time>.
   Reads the Supabase settings from .env.supabase.local.
   ============================================================ */
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const DATA = path.join(ROOT, ".data", "cms");
const COLLECTIONS = ["projects", "roles", "singletons", "media", "activity", "releases"];
const FILE_URL = /\/panel\/media\/file\/([A-Za-z0-9._/-]+)/g;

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

/** Every uploaded file the live documents point at. */
function fileKeys(collections) {
  const keys = new Set();
  for (const docs of Object.values(collections)) {
    for (const match of JSON.stringify(docs).matchAll(FILE_URL)) keys.add(match[1]);
  }
  return [...keys];
}

async function main() {
  const collections = {};
  for (const collection of COLLECTIONS) {
    const rows = await rpc("cms_list", { p_collection: collection });
    collections[collection] = rows
      .sort((a, b) => a.position - b.position)
      .map((row) => ({ id: row.id, position: row.position, updatedAt: new Date(row.updated_at).toISOString(), data: row.data }));
  }
  if (collections.singletons.length === 0) throw new Error("The live store is empty. Nothing was copied.");

  const files = [];
  for (const key of fileKeys(collections)) {
    const [row] = await rpc("cms_file_get", { p_key: key });
    if (row) files.push({ key, contentType: row.content_type, bytes: Buffer.from(row.base64, "base64") });
    else process.stderr.write(`missing on live: ${key}\n`);
  }

  if (existsSync(DATA)) {
    const backup = path.join(ROOT, ".data", `cms-backup-${new Date().toISOString().replace(/[:.]/g, "-")}`);
    cpSync(DATA, backup, { recursive: true });
    rmSync(DATA, { recursive: true });
    process.stdout.write(`previous store → ${path.relative(ROOT, backup)}\n`);
  }
  mkdirSync(DATA, { recursive: true });
  for (const [collection, docs] of Object.entries(collections)) {
    writeFileSync(path.join(DATA, `${collection}.json`), `${JSON.stringify(docs, null, 2)}\n`, "utf8");
    process.stdout.write(`${collection}: ${docs.length}\n`);
  }
  for (const file of files) {
    const full = path.join(DATA, "files", file.key);
    mkdirSync(path.dirname(full), { recursive: true });
    writeFileSync(full, file.bytes);
    writeFileSync(`${full}.type`, file.contentType, "utf8");
  }
  process.stdout.write(`files: ${files.length}\n`);
}

main().catch((error) => {
  process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
  process.exitCode = 1;
});
