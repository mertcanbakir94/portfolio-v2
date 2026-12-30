-- ============================================================
-- Failed password attempts (panel sign-in, case-study unlocks),
-- shared by every server instance. Before this, each serverless
-- instance counted on its own, so the limits could be multiplied.
-- Keys arrive as SHA-256 hashes: no address or email is stored.
-- Same gate as 0001_cms.sql: only callers with the server token.
-- ============================================================

create table if not exists private.cms_attempts (
  bucket text not null check (bucket ~ '^[a-z][a-z0-9-]{0,39}$'),
  key_hash text not null check (key_hash ~ '^[0-9a-f]{64}$'),
  at timestamptz not null default now()
);
create index if not exists cms_attempts_lookup on private.cms_attempts (bucket, key_hash, at);
revoke all on private.cms_attempts from public, anon, authenticated;

-- p_action: 'check' (no write), 'hit' (record a failed attempt), 'reset' (forget the key).
-- Returns milliseconds until the next attempt is allowed: 0 when allowed.
create or replace function public.cms_attempt(
  p_token text, p_action text, p_bucket text, p_key_hash text, p_max integer, p_window_seconds integer
)
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_since timestamptz;
  v_count integer;
  v_oldest timestamptz;
begin
  perform private.cms_check(p_token);
  if p_action not in ('check', 'hit', 'reset')
     or p_bucket !~ '^[a-z][a-z0-9-]{0,39}$'
     or p_key_hash !~ '^[0-9a-f]{64}$'
     or p_max not between 1 and 1000
     or p_window_seconds not between 1 and 86400 then
    raise exception 'cms: bad attempt arguments' using errcode = '22023';
  end if;

  if p_action = 'reset' then
    delete from private.cms_attempts a where a.bucket = p_bucket and a.key_hash = p_key_hash;
    return 0;
  end if;

  v_since := now() - make_interval(secs => p_window_seconds);
  if p_action = 'hit' then
    insert into private.cms_attempts (bucket, key_hash) values (p_bucket, p_key_hash);
    -- keep the table small: nothing older than a day is ever needed
    delete from private.cms_attempts a where a.at < now() - interval '1 day';
  end if;

  select count(*), min(a.at) into v_count, v_oldest
    from private.cms_attempts a
   where a.bucket = p_bucket and a.key_hash = p_key_hash and a.at > v_since;

  if v_count < p_max then
    return 0;
  end if;
  return greatest(1, ceil(extract(epoch from (v_oldest + make_interval(secs => p_window_seconds) - now())) * 1000))::bigint;
end;
$$;

revoke all on function public.cms_attempt(text, text, text, text, integer, integer) from public, authenticated;
grant execute on function public.cms_attempt(text, text, text, text, integer, integer) to anon;
