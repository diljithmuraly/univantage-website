-- Summer Abroad by Univantage — database schema
-- Run this once in Supabase: SQL Editor → New query → paste → Run.
-- Then run seed.sql to load the starting content.

create extension if not exists "pgcrypto";

-- Who may use the website editor -----------------------------------------
create table if not exists public.admins (
  email text primary key,
  name text,
  created_at timestamptz not null default now()
);

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admins where lower(email) = lower(coalesce(auth.jwt() ->> 'email', '')));
$$;

-- Editable content ----------------------------------------------------------
create table if not exists public.site_content (
  key text primary key,                -- global, home, about, care
  data jsonb not null default '{}',
  updated_at timestamptz not null default now(),
  updated_by text
);

create table if not exists public.countries (
  code text primary key check (code in ('IN','AE','NP','LK','BT','INTL')),
  sort int not null default 0,
  data jsonb not null default '{}',
  updated_at timestamptz not null default now(),
  updated_by text
);

create table if not exists public.destinations (
  slug text primary key check (slug ~ '^[a-z0-9-]+$'),
  sort int not null default 0,
  published boolean not null default true,
  data jsonb not null default '{}',
  updated_at timestamptz not null default now(),
  updated_by text
);

-- Every save keeps the previous version, so changes can be undone ------------
create table if not exists public.content_history (
  id bigint generated always as identity primary key,
  table_name text not null,
  row_key text not null,
  data jsonb not null,
  saved_at timestamptz not null default now(),
  saved_by text
);

create or replace function public.keep_history() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  -- tg_argv[0] names the key column of the table (key, code or slug)
  insert into public.content_history (table_name, row_key, data, saved_by)
  values (tg_table_name, to_jsonb(old) ->> tg_argv[0], to_jsonb(old), old.updated_by);
  new.updated_at := now();
  return new;
end $$;

drop trigger if exists site_content_history on public.site_content;
create trigger site_content_history before update on public.site_content for each row execute function public.keep_history('key');
drop trigger if exists countries_history on public.countries;
create trigger countries_history before update on public.countries for each row execute function public.keep_history('code');
drop trigger if exists destinations_history on public.destinations;
create trigger destinations_history before update on public.destinations for each row execute function public.keep_history('slug');

-- Enquiries, counselling calls and info-session sign-ups ----------------------
create table if not exists public.enquiries (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  kind text not null check (kind in ('enquiry','call','session')),
  country text not null default 'INTL',
  name text not null,
  email text,
  phone text,
  role text,
  interest text,
  city text,
  slot text,
  message text,
  details jsonb not null default '{}',
  status text not null default 'new' check (status in ('new','contacted','booked','closed')),
  notes text
);
create index if not exists enquiries_created_idx on public.enquiries (created_at desc);

-- Row level security ----------------------------------------------------------
alter table public.admins enable row level security;
alter table public.site_content enable row level security;
alter table public.countries enable row level security;
alter table public.destinations enable row level security;
alter table public.content_history enable row level security;
alter table public.enquiries enable row level security;

-- Public website: read content only
drop policy if exists "public read content" on public.site_content;
create policy "public read content" on public.site_content for select using (true);
drop policy if exists "public read countries" on public.countries;
create policy "public read countries" on public.countries for select using (true);
drop policy if exists "public read destinations" on public.destinations;
create policy "public read destinations" on public.destinations for select using (published or public.is_admin());

-- Visitors can send an enquiry but never read anyone's
drop policy if exists "anyone can enquire" on public.enquiries;
create policy "anyone can enquire" on public.enquiries for insert to anon, authenticated with check (status = 'new' and notes is null);

-- Editors manage everything
drop policy if exists "admins manage content" on public.site_content;
create policy "admins manage content" on public.site_content for all to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists "admins manage countries" on public.countries;
create policy "admins manage countries" on public.countries for all to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists "admins manage destinations" on public.destinations;
create policy "admins manage destinations" on public.destinations for all to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists "admins read history" on public.content_history;
create policy "admins read history" on public.content_history for select to authenticated using (public.is_admin());
drop policy if exists "admins manage enquiries" on public.enquiries;
create policy "admins manage enquiries" on public.enquiries for all to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists "admins see admins" on public.admins;
create policy "admins see admins" on public.admins for select to authenticated using (public.is_admin());

-- Media library (photos, logos, films) -----------------------------------------
insert into storage.buckets (id, name, public) values ('media', 'media', true)
on conflict (id) do update set public = true;

drop policy if exists "public read media" on storage.objects;
create policy "public read media" on storage.objects for select using (bucket_id = 'media');
drop policy if exists "admins upload media" on storage.objects;
create policy "admins upload media" on storage.objects for insert to authenticated with check (bucket_id = 'media' and public.is_admin());
drop policy if exists "admins change media" on storage.objects;
create policy "admins change media" on storage.objects for update to authenticated using (bucket_id = 'media' and public.is_admin());
drop policy if exists "admins delete media" on storage.objects;
create policy "admins delete media" on storage.objects for delete to authenticated using (bucket_id = 'media' and public.is_admin());
