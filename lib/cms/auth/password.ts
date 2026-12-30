/* ============================================================
   Password hashing (scrypt), for the panel owner and the
   case-study locks.
   Stored as "scrypt:<log2 N>:<salt hex>:<hash hex>"; hashes made
   before the cost was raised read "scrypt:<salt hex>:<hash hex>"
   (N = 2^14) and still verify. Colons, not dollar signs: Next
   expands "$NAME" inside .env files.
   ============================================================ */
import { createHash, randomBytes, scrypt, scryptSync, timingSafeEqual } from "node:crypto";

const SCHEME = "scrypt";
const SALT_BYTES = 16;
const KEY_BYTES = 64;
const FINGERPRINT_LENGTH = 16;
/** N = 2^17, OWASP's minimum for scrypt (r = 8, p = 1). */
const LOG_COST = 17;
/** Cost of hashes stored in the older three-part form. */
const LEGACY_LOG_COST = 14;
/** Accepted range when reading a stored hash, so a bad value cannot make verification hang. */
const MIN_LOG_COST = 14;
const MAX_LOG_COST = 20;
const BLOCK_SIZE = 8;

/** scrypt needs 128 · N · r bytes; Node's default ceiling (32 MB) is too low above N = 2^14. */
function options(logCost: number) {
  const N = 2 ** logCost;
  return { N, r: BLOCK_SIZE, p: 1, maxmem: 256 * N * BLOCK_SIZE };
}

export function hashPassword(password: string, salt: Buffer = randomBytes(SALT_BYTES)): string {
  const key = scryptSync(password, salt, KEY_BYTES, options(LOG_COST));
  return `${SCHEME}:${LOG_COST}:${salt.toString("hex")}:${key.toString("hex")}`;
}

/** scrypt off the event loop, so a burst of sign-in attempts cannot stall the server. */
function deriveKey(password: string, salt: Buffer, logCost: number): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(password, salt, KEY_BYTES, options(logCost), (error, key) => (error ? reject(error) : resolve(key)));
  });
}

interface ParsedHash {
  logCost: number;
  salt: Buffer;
  key: Buffer;
}

function parseHash(stored: string): ParsedHash | null {
  const parts = stored.split(":");
  if (parts[0] !== SCHEME) return null;
  const [logText, saltHex, keyHex] = parts.length === 4 ? parts.slice(1) : parts.length === 3 ? [String(LEGACY_LOG_COST), ...parts.slice(1)] : [];
  const logCost = Number(logText);
  if (!Number.isInteger(logCost) || logCost < MIN_LOG_COST || logCost > MAX_LOG_COST || !saltHex || !keyHex) return null;
  const key = Buffer.from(keyHex, "hex");
  return key.length === KEY_BYTES ? { logCost, salt: Buffer.from(saltHex, "hex"), key } : null;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const parsed = parseHash(stored);
  if (!parsed) return false;
  const actual = await deriveKey(password, parsed.salt, parsed.logCost);
  return timingSafeEqual(actual, parsed.key);
}

/**
 * A short, non-reversible mark of the stored hash. Sessions carry it, so changing the password
 * signs out every session that was issued under the old one.
 */
export function passwordFingerprint(stored: string): string {
  return createHash("sha256").update(stored).digest("hex").slice(0, FINGERPRINT_LENGTH);
}
