#!/usr/bin/env node
/* ============================================================
   Sets up local sign-in for the content panel.

     npm run panel:setup                 → owner account with a generated password
     npm run panel:setup -- --password   → asks for a password of your own

   Writes PANEL_ADMIN_EMAIL, PANEL_ADMIN_PASSWORD_HASH and
   PANEL_SESSION_SECRET to .env.local. A generated password is
   also saved to .env.test.local (PANEL_E2E_PASSWORD) for the
   browser tests; a password you type is not stored anywhere.
   Both files are git-ignored (.env*).
   ============================================================ */
import { randomBytes, scryptSync } from "node:crypto";
import { chmodSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { createInterface } from "node:readline/promises";

const ROOT = process.cwd();
const ENV_FILE = path.join(ROOT, ".env.local");
const TEST_ENV_FILE = path.join(ROOT, ".env.test.local");
const MIN_PASSWORD_LENGTH = 12;

/** Same format as lib/cms/auth/password.ts: scrypt with N = 2^17, r = 8, p = 1. */
function hashPassword(password) {
  const salt = randomBytes(16);
  const logCost = 17;
  const N = 2 ** logCost;
  const key = scryptSync(password, salt, 64, { N, r: 8, p: 1, maxmem: 256 * N * 8 });
  return `scrypt:${logCost}:${salt.toString("hex")}:${key.toString("hex")}`;
}

/** Replace or append KEY=value lines, keeping everything else in the file. */
function upsertEnv(file, values) {
  const lines = existsSync(file) ? readFileSync(file, "utf8").split("\n") : [];
  const remaining = new Map(Object.entries(values));
  const next = lines.map((line) => {
    const key = line.split("=")[0];
    if (!remaining.has(key)) return line;
    const value = remaining.get(key);
    remaining.delete(key);
    return `${key}=${value}`;
  });
  for (const [key, value] of remaining) next.push(`${key}=${value}`);
  writeFileSync(file, `${next.filter((line, index) => line !== "" || index < next.length - 1).join("\n")}\n`, { mode: 0o600 });
  chmodSync(file, 0o600); // the mode above only applies when the file is created
}

function readEnv(file, key) {
  if (!existsSync(file)) return undefined;
  const line = readFileSync(file, "utf8")
    .split("\n")
    .find((entry) => entry.startsWith(`${key}=`));
  return line ? line.slice(key.length + 1) : undefined;
}

async function ask(question) {
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  try {
    return (await rl.question(question)).trim();
  } finally {
    rl.close();
  }
}

async function main() {
  const args = process.argv.slice(2);
  const emailFlag = args.find((arg) => arg.startsWith("--email="));
  const ownPassword = args.includes("--password");

  const email = (emailFlag ? emailFlag.slice("--email=".length) : readEnv(ENV_FILE, "PANEL_ADMIN_EMAIL")) ?? (await ask("Panel e-mail: "));
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("Enter a valid e-mail address.");

  const password = ownPassword ? await ask(`Password (at least ${MIN_PASSWORD_LENGTH} characters): `) : randomBytes(18).toString("base64url");
  if (password.length < MIN_PASSWORD_LENGTH) throw new Error(`The password must be at least ${MIN_PASSWORD_LENGTH} characters long.`);

  upsertEnv(ENV_FILE, {
    PANEL_ADMIN_EMAIL: email.toLowerCase(),
    PANEL_ADMIN_PASSWORD_HASH: hashPassword(password),
    PANEL_SESSION_SECRET: readEnv(ENV_FILE, "PANEL_SESSION_SECRET") ?? randomBytes(48).toString("base64url"),
  });

  if (ownPassword) {
    process.stdout.write(".env.local updated. Your password was not stored anywhere.\n");
    return;
  }
  upsertEnv(TEST_ENV_FILE, { PANEL_E2E_EMAIL: email.toLowerCase(), PANEL_E2E_PASSWORD: password });
  process.stdout.write(".env.local updated. The generated password is in .env.test.local (PANEL_E2E_PASSWORD).\n");
}

main().catch((error) => {
  process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
  process.exitCode = 1;
});
