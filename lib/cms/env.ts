/* ============================================================
   Panel configuration from the environment.
   With the Supabase settings the content is stored in Supabase
   (production); without them it is kept in local files, for
   development and tests. Sign-in is always the owner account from
   the environment (PANEL_ADMIN_*).
   ============================================================ */
import path from "node:path";

type Env = Record<string, string | undefined>;

export type CmsBackend = "supabase" | "local";

export interface SupabaseConfig {
  url: string;
  /**
   * The key the server calls the API with: the secret key (SUPABASE_SECRET_KEY, role service_role)
   * when set, else the publishable key. Once the secret key is in place, migration 0003 takes the
   * database functions away from the publishable key's anon role.
   */
  key: string;
  /** Server-only secret the database functions check (see supabase/migrations/0001_cms.sql). */
  serverToken: string;
}

export interface LocalAuthConfig {
  email: string;
  passwordHash: string;
  sessionSecret: string;
}

const MIN_SECRET_LENGTH = 32;

export function supabaseConfig(env: Env = process.env): SupabaseConfig | null {
  const url = env.SUPABASE_URL?.replace(/\/+$/, "");
  const key = env.SUPABASE_SECRET_KEY?.trim() || env.SUPABASE_PUBLISHABLE_KEY;
  const serverToken = env.CMS_SERVER_TOKEN;
  // The token is the only gate on the database functions: refuse a short one rather than run with it.
  if (serverToken !== undefined && serverToken.length < MIN_SECRET_LENGTH) {
    throw new Error(`CMS_SERVER_TOKEN must be at least ${MIN_SECRET_LENGTH} characters`);
  }
  return url && key && serverToken ? { url, key, serverToken } : null;
}

export function cmsBackend(env: Env = process.env): CmsBackend {
  return supabaseConfig(env) ? "supabase" : "local";
}

/** Local sign-in settings, or null when the panel has not been set up (run `npm run panel:setup`). */
export function localAuthConfig(env: Env = process.env): LocalAuthConfig | null {
  const email = env.PANEL_ADMIN_EMAIL;
  const passwordHash = env.PANEL_ADMIN_PASSWORD_HASH;
  const sessionSecret = env.PANEL_SESSION_SECRET;
  if (!email || !passwordHash || !sessionSecret) return null;
  if (sessionSecret.length < MIN_SECRET_LENGTH) return null;
  return { email: email.trim().toLowerCase(), passwordHash, sessionSecret };
}

/** Folder of the local file store. */
export function dataDir(env: Env = process.env): string {
  // The ignore comments keep the build from tracing the whole project into
  // the server bundle: the local store is never used on Vercel.
  return path.resolve(
    /* turbopackIgnore: true */ env.CMS_DATA_DIR ?? path.join(/* turbopackIgnore: true */ process.cwd(), ".data", "cms"),
  );
}
