-- Phase 3: staff roles, notification log, contact emails on profiles.
-- Run once in Supabase (SQL Editor → New query → paste → Run), after schema.sql and phase2.sql. Safe to re-run.

-- Staff roles ------------------------------------------------------------------
-- owner: everything, including managing staff
-- editor: website content, destinations, countries, media
-- enquiries: enquiries inbox
-- operations: cohorts, bookings, documents, payments, schools, updates (and enquiries)
alter table public.admins add column if not exists role text not null default 'owner';
do $$ begin
  alter table public.admins add constraint admins_role_check check (role in ('owner', 'editor', 'enquiries', 'operations'));
exception when duplicate_object then null; end $$;

create or replace function public.staff_role() returns text
language sql stable security definer set search_path = public as $$
  select role from public.admins where lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''));
$$;

create or replace function public.has_role(variadic roles text[]) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(public.staff_role() = 'owner' or public.staff_role() = any(roles), false);
$$;

-- Content: owners and editors
drop policy if exists "admins manage content" on public.site_content;
create policy "admins manage content" on public.site_content for all to authenticated using (public.has_role('editor')) with check (public.has_role('editor'));
drop policy if exists "admins manage countries" on public.countries;
create policy "admins manage countries" on public.countries for all to authenticated using (public.has_role('editor')) with check (public.has_role('editor'));
drop policy if exists "admins manage destinations" on public.destinations;
create policy "admins manage destinations" on public.destinations for all to authenticated using (public.has_role('editor')) with check (public.has_role('editor'));
drop policy if exists "admins upload media" on storage.objects;
create policy "admins upload media" on storage.objects for insert to authenticated with check (bucket_id = 'media' and public.has_role('editor'));
drop policy if exists "admins change media" on storage.objects;
create policy "admins change media" on storage.objects for update to authenticated using (bucket_id = 'media' and public.has_role('editor'));
drop policy if exists "admins delete media" on storage.objects;
create policy "admins delete media" on storage.objects for delete to authenticated using (bucket_id = 'media' and public.has_role('editor'));

-- Enquiries: enquiries and operations staff
drop policy if exists "admins manage enquiries" on public.enquiries;
create policy "admins manage enquiries" on public.enquiries for all to authenticated using (public.has_role('enquiries', 'operations')) with check (public.has_role('enquiries', 'operations'));

-- Families, bookings, documents, payments, schools: operations staff
create or replace function public.can_see_booking(b uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select public.has_role('operations') or exists (
    select 1 from public.bookings k
    left join public.students s on s.id = k.student_id
    where k.id = b and (k.parent_id = auth.uid() or s.user_id = auth.uid())
  );
$$;

do $$
declare t text;
begin
  foreach t in array array['profiles', 'schools', 'school_members', 'students', 'cohorts', 'bookings', 'documents', 'signatures', 'payments', 'updates'] loop
    execute format('drop policy if exists "admins manage %1$s" on public.%1$I', t);
    execute format('create policy "admins manage %1$s" on public.%1$I for all using (public.has_role(''operations'')) with check (public.has_role(''operations''))', t);
  end loop;
end $$;

drop policy if exists "own profile" on public.profiles;
create policy "own profile" on public.profiles for select using (id = auth.uid() or public.has_role('operations'));
drop policy if exists "members see school" on public.schools;
create policy "members see school" on public.schools for select using (id in (select public.my_school_ids()) or public.has_role('operations'));
drop policy if exists "see own membership" on public.school_members;
create policy "see own membership" on public.school_members for select using (user_id = auth.uid() or public.has_role('operations'));
drop policy if exists "anyone sees open cohorts" on public.cohorts;
create policy "anyone sees open cohorts" on public.cohorts for select using (status <> 'draft' or public.has_role('operations'));
drop policy if exists "families see updates" on public.updates;
create policy "families see updates" on public.updates for select using (
  public.has_role('operations')
  or (scope = 'booking' and public.can_see_booking(booking_id))
  or (scope = 'cohort' and exists (select 1 from public.bookings k where k.cohort_id = updates.cohort_id and public.can_see_booking(k.id)))
  or (scope = 'school' and (school_id in (select public.my_school_ids()) or exists (select 1 from public.bookings k where k.school_id = updates.school_id and public.can_see_booking(k.id))))
);
drop policy if exists "admins manage document files" on storage.objects;
create policy "admins manage document files" on storage.objects for all to authenticated
  using (bucket_id = 'documents' and public.has_role('operations')) with check (bucket_id = 'documents' and public.has_role('operations'));

-- Only owners manage the staff list; every staff member can see it
drop policy if exists "admins see admins" on public.admins;
create policy "admins see admins" on public.admins for select to authenticated using (public.is_admin());
drop policy if exists "owners manage admins" on public.admins;
create policy "owners manage admins" on public.admins for all to authenticated using (public.staff_role() = 'owner') with check (public.staff_role() = 'owner');

-- Contact email on profiles (so the site can send emails without reading the auth schema) ------
alter table public.profiles add column if not exists email text;
update public.profiles p set email = u.email from auth.users u where u.id = p.id and p.email is null;

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  meta jsonb := coalesce(new.raw_user_meta_data, '{}');
  r text := coalesce(meta ->> 'role', 'parent');
  sid uuid;
begin
  if r not in ('parent', 'student', 'school') then r := 'parent'; end if;
  insert into public.profiles (id, role, full_name, phone, country, email)
  values (new.id, r, coalesce(meta ->> 'full_name', ''), meta ->> 'phone', coalesce(meta ->> 'country', 'INTL'), new.email)
  on conflict (id) do nothing;

  if r = 'student' then
    update public.students set user_id = new.id where lower(student_email) = lower(new.email) and user_id is null;
  elsif r = 'school' and coalesce(meta ->> 'school_name', '') <> '' then
    insert into public.schools (name, city, country, curriculum, partner_id, estimate)
    values (meta ->> 'school_name', meta ->> 'school_city', coalesce(meta ->> 'country', 'INTL'), meta ->> 'curriculum', meta ->> 'partner_id', meta ->> 'estimate')
    returning id into sid;
    insert into public.school_members (school_id, user_id, role, job_title) values (sid, new.id, 'coordinator', meta ->> 'job_title');
  end if;
  return new;
end $$;

-- Notification log: what was sent, to whom, and a key so nothing is sent twice --------------
create table if not exists public.notifications (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  channel text not null check (channel in ('email', 'whatsapp')),
  recipient text not null,
  kind text not null,
  dedupe_key text unique,
  subject text,
  status text not null default 'sent' check (status in ('sent', 'failed', 'skipped')),
  error text
);
alter table public.notifications enable row level security;
drop policy if exists "staff read notifications" on public.notifications;
create policy "staff read notifications" on public.notifications for select to authenticated using (public.has_role('operations', 'enquiries'));

-- Where an enquiry came from (ads, campaigns) --------------------------------------------
alter table public.enquiries add column if not exists campaign jsonb not null default '{}';
