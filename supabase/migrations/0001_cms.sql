-- ============================================================
-- Content panel storage (panel.mertcanbakir.com)
--
-- Only the site's own server reads or writes this data. It calls
-- the functions below with the public publishable key plus a
-- server token (CMS_SERVER_TOKEN, a server-only env var). The
-- tables have RLS on and no policies, so nothing is reachable
-- through the REST API directly; every function checks the token
-- first. Sign-in to the panel happens in the app (env-based owner
-- account), not in Supabase Auth.
--
-- After applying, register the token's SHA-256 (hex):
--   insert into private.cms_server_keys (key_hash) values ('<sha256 hex of the token>');
-- ============================================================

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create table if not exists private.cms_server_keys (
  key_hash text primary key check (key_hash ~ '^[0-9a-f]{64}$'),
  created_at timestamptz not null default now()
);

create table if not exists public.cms_documents (
  collection text not null check (collection in ('projects', 'roles', 'singletons', 'media', 'activity', 'releases')),
  id text not null check (id ~ '^[a-z0-9][a-z0-9_-]{0,79}$'),
  position integer not null default 0 check (position >= 0),
  data jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (collection, id)
);
create index if not exists cms_documents_order_idx on public.cms_documents (collection, position);
alter table public.cms_documents enable row level security;

-- Uploaded images (served by the app at /panel/media/file/<key>).
create table if not exists public.cms_files (
  key text primary key check (key ~ '^[a-z0-9][a-z0-9._-]*(/[a-z0-9][a-z0-9._-]*)*$' and key !~ '\.\.' and length(key) <= 300),
  content_type text not null check (content_type in ('image/jpeg', 'image/png', 'image/webp', 'image/svg+xml')),
  bytes bytea not null check (octet_length(bytes) <= 10485760),
  updated_at timestamptz not null default now()
);
alter table public.cms_files enable row level security;

revoke all on public.cms_documents, public.cms_files from anon, authenticated;

-- ---------- token check ----------

create or replace function private.cms_check(p_token text)
returns void
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if p_token is null or not exists (
    select 1 from private.cms_server_keys k
     where k.key_hash = encode(extensions.digest(p_token, 'sha256'), 'hex')
  ) then
    raise exception 'cms: not allowed' using errcode = '42501';
  end if;
end;
$$;
revoke all on function private.cms_check(text) from public, anon, authenticated;

-- ---------- documents ----------

create or replace function public.cms_list(p_token text, p_collection text)
returns table (id text, "position" integer, updated_at timestamptz, data jsonb)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform private.cms_check(p_token);
  return query
    select d.id, d.position, d.updated_at, d.data
      from public.cms_documents d
     where d.collection = p_collection
     order by d.position, d.id;
end;
$$;

create or replace function public.cms_get(p_token text, p_collection text, p_id text)
returns table (id text, "position" integer, updated_at timestamptz, data jsonb)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform private.cms_check(p_token);
  return query
    select d.id, d.position, d.updated_at, d.data
      from public.cms_documents d
     where d.collection = p_collection and d.id = p_id;
end;
$$;

-- Create or replace a document. A new one goes to the end, or to p_position (later ones move down).
create or replace function public.cms_put(p_token text, p_collection text, p_id text, p_data jsonb, p_position integer default null)
returns table (id text, "position" integer, updated_at timestamptz, data jsonb)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_count integer;
  v_at integer;
begin
  perform private.cms_check(p_token);
  perform pg_advisory_xact_lock(hashtext('cms:' || p_collection));

  if exists (select 1 from public.cms_documents d where d.collection = p_collection and d.id = p_id) then
    update public.cms_documents d
       set data = p_data, updated_at = now()
     where d.collection = p_collection and d.id = p_id;
  else
    select count(*) into v_count from public.cms_documents d where d.collection = p_collection;
    v_at := least(greatest(coalesce(p_position, v_count), 0), v_count);
    update public.cms_documents d
       set position = d.position + 1
     where d.collection = p_collection and d.position >= v_at;
    insert into public.cms_documents (collection, id, position, data)
    values (p_collection, p_id, v_at, p_data);
  end if;

  return query
    select d.id, d.position, d.updated_at, d.data
      from public.cms_documents d
     where d.collection = p_collection and d.id = p_id;
end;
$$;

create or replace function public.cms_remove(p_token text, p_collection text, p_id text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.cms_check(p_token);
  perform pg_advisory_xact_lock(hashtext('cms:' || p_collection));
  delete from public.cms_documents d where d.collection = p_collection and d.id = p_id;
  -- close the gap
  update public.cms_documents d
     set position = o.rn - 1
    from (select x.id, row_number() over (order by x.position, x.id) as rn
            from public.cms_documents x where x.collection = p_collection) o
   where d.collection = p_collection and d.id = o.id and d.position <> o.rn - 1;
end;
$$;

-- Set the order of a collection. `p_ids` lists every document once, first to last.
create or replace function public.cms_reorder(p_token text, p_collection text, p_ids text[])
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_len integer := coalesce(array_length(p_ids, 1), 0);
begin
  perform private.cms_check(p_token);
  perform pg_advisory_xact_lock(hashtext('cms:' || p_collection));
  if (select count(*) from public.cms_documents d where d.collection = p_collection) <> v_len
     or (select count(distinct t.id) from unnest(p_ids) as t(id)) <> v_len
     or exists (select 1 from unnest(p_ids) as t(id)
                 where not exists (select 1 from public.cms_documents d where d.collection = p_collection and d.id = t.id)) then
    raise exception 'cms: the list changed' using errcode = '40001';
  end if;
  update public.cms_documents d
     set position = o.ord - 1
    from unnest(p_ids) with ordinality as o(id, ord)
   where d.collection = p_collection and d.id = o.id;
end;
$$;

-- ---------- files ----------

create or replace function public.cms_file_put(p_token text, p_key text, p_content_type text, p_base64 text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.cms_check(p_token);
  insert into public.cms_files (key, content_type, bytes)
  values (p_key, p_content_type, decode(p_base64, 'base64'))
  on conflict (key) do update set content_type = excluded.content_type, bytes = excluded.bytes, updated_at = now();
end;
$$;

create or replace function public.cms_file_get(p_token text, p_key text)
returns table (content_type text, base64 text)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform private.cms_check(p_token);
  return query select f.content_type, encode(f.bytes, 'base64') from public.cms_files f where f.key = p_key;
end;
$$;

create or replace function public.cms_file_remove(p_token text, p_key text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.cms_check(p_token);
  delete from public.cms_files f where f.key = p_key;
end;
$$;

-- The server calls these with the publishable (anon) key; the token is the real gate.
revoke all on function public.cms_list(text, text), public.cms_get(text, text, text), public.cms_put(text, text, text, jsonb, integer),
  public.cms_remove(text, text, text), public.cms_reorder(text, text, text[]),
  public.cms_file_put(text, text, text, text), public.cms_file_get(text, text), public.cms_file_remove(text, text)
  from public, authenticated;
grant execute on function public.cms_list(text, text), public.cms_get(text, text, text), public.cms_put(text, text, text, jsonb, integer),
  public.cms_remove(text, text, text), public.cms_reorder(text, text, text[]),
  public.cms_file_put(text, text, text, text), public.cms_file_get(text, text), public.cms_file_remove(text, text)
  to anon;
