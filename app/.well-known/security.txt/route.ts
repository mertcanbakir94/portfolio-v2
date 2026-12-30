import { getSiteContent } from "@/lib/site-content/server";

/** How long a published security.txt stays valid (RFC 9116 asks for less than a year). */
const VALID_DAYS = 300;

/** /.well-known/security.txt (RFC 9116): where to report a security problem. The contact is the site e-mail from the panel. */
export async function GET(): Promise<Response> {
  const { site } = await getSiteContent();
  const expires = new Date(Date.now() + VALID_DAYS * 24 * 60 * 60 * 1000).toISOString();
  const body = [`Contact: mailto:${site.email}`, `Expires: ${expires}`, "Preferred-Languages: tr, en", `Canonical: ${site.url}/.well-known/security.txt`, ""].join("\n");
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=86400" } });
}
