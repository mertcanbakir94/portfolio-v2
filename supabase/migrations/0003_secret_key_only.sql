-- ============================================================
-- Take the CMS functions away from the public API key.
--
-- Until now the server called them with the publishable key
-- (role anon), and the server token inside each function was the
-- only gate. From here on the server uses the project's secret
-- key (SUPABASE_SECRET_KEY, role service_role), so a leaked token
-- alone can no longer reach them through the public key, and the
-- advisor's "anon can execute SECURITY DEFINER" warnings go away.
-- The token check inside every function stays.
--
-- Apply ONLY after SUPABASE_SECRET_KEY is set on Vercel (Production)
-- and a deployment with it is live; before that the site would lose
-- its content store and the panel its sign-in limits.
-- ============================================================

revoke execute on function
  public.cms_list(text, text),
  public.cms_get(text, text, text),
  public.cms_put(text, text, text, jsonb, integer),
  public.cms_remove(text, text, text),
  public.cms_reorder(text, text, text[]),
  public.cms_file_put(text, text, text, text),
  public.cms_file_get(text, text),
  public.cms_file_remove(text, text),
  public.cms_attempt(text, text, text, text, integer, integer)
  from anon;

grant execute on function
  public.cms_list(text, text),
  public.cms_get(text, text, text),
  public.cms_put(text, text, text, jsonb, integer),
  public.cms_remove(text, text, text),
  public.cms_reorder(text, text, text[]),
  public.cms_file_put(text, text, text, text),
  public.cms_file_get(text, text),
  public.cms_file_remove(text, text),
  public.cms_attempt(text, text, text, text, integer, integer)
  to service_role;
