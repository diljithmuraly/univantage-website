-- Phase 2: family, student and school accounts, bookings, documents, online signing, payments.
-- Run once in Supabase (SQL Editor → New query → paste → Run), after schema.sql.
-- Safe to re-run.

-- People ---------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role text not null default 'parent' check (role in ('parent', 'student', 'school')),
  full_name text not null default '',
  phone text,
  country text not null default 'INTL',
  created_at timestamptz not null default now()
);

create table if not exists public.schools (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  city text,
  country text not null default 'INTL',
  curriculum text,
  partner_id text,
  estimate text,
  join_code text not null unique default upper(substr(md5(gen_random_uuid()::text), 1, 6)),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now()
);

create table if not exists public.school_members (
  school_id uuid not null references public.schools (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null default 'coordinator' check (role in ('coordinator', 'teacher')),
  job_title text,
  primary key (school_id, user_id)
);

create table if not exists public.students (
  id uuid primary key default gen_random_uuid(),
  parent_id uuid not null references auth.users (id) on delete cascade,
  user_id uuid references auth.users (id) on delete set null,      -- the student's own login, if any
  student_email text,                                                -- links a student login automatically
  full_name text not null,
  grade text,
  date_of_birth date,
  school_id uuid references public.schools (id) on delete set null,
  school_name text,
  created_at timestamptz not null default now()
);

-- Programs and bookings ---------------------------------------------------------
create table if not exists public.cohorts (
  id uuid primary key default gen_random_uuid(),
  destination_slug text not null references public.destinations (slug) on delete cascade,
  country text not null check (country in ('IN', 'AE', 'NP', 'LK', 'BT', 'INTL')),
  name text not null,
  start_date date,
  end_date date,
  capacity int not null default 30,
  currency text not null default 'USD',
  fee numeric(12, 2) not null default 0,
  schedule jsonb not null default '[]',   -- [{ "label": "Deposit", "amount": 1000, "due": "2027-01-15" }, ...]
  status text not null default 'open' check (status in ('draft', 'open', 'closed')),
  created_at timestamptz not null default now()
);

create table if not exists public.bookings (
  id uuid primary key default gen_random_uuid(),
  ref text not null unique default ('UV-' || to_char(now(), 'YY') || '-' || upper(substr(md5(gen_random_uuid()::text), 1, 5))),
  student_id uuid not null references public.students (id) on delete cascade,
  parent_id uuid not null references auth.users (id) on delete cascade,
  cohort_id uuid not null references public.cohorts (id),
  school_id uuid references public.schools (id) on delete set null,
  status text not null default 'reserved' check (status in ('reserved', 'confirmed', 'cancelled', 'completed')),
  visa_status text not null default 'not_started' check (visa_status in ('not_started', 'preparing', 'submitted', 'approved', 'refused', 'not_required')),
  currency text not null,
  total numeric(12, 2) not null default 0,
  admin_notes text,
  created_at timestamptz not null default now(),
  unique (student_id, cohort_id)
);

create table if not exists public.documents (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings (id) on delete cascade,
  kind text not null check (kind in ('passport', 'photo', 'local', 'visa', 'other')),
  path text not null,                    -- object path in the private "documents" bucket
  file_name text,
  status text not null default 'uploaded' check (status in ('uploaded', 'verified', 'rejected')),
  review_note text,
  uploaded_at timestamptz not null default now()
);

create table if not exists public.signatures (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings (id) on delete cascade,
  form text not null check (form in ('consent', 'allergy', 'medical')),
  answers jsonb not null default '{}',
  form_text text not null default '',    -- the exact wording that was signed
  signer_name text not null,
  signer_id uuid references auth.users (id),
  signed_at timestamptz not null default now(),
  ip text,
  user_agent text,
  content_hash text not null,
  unique (booking_id, form)
);

create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings (id) on delete cascade,
  label text not null,
  amount numeric(12, 2) not null,
  currency text not null,
  due_date date,
  sort int not null default 0,
  status text not null default 'due' check (status in ('due', 'processing', 'paid', 'waived')),
  method text,                           -- razorpay, ccavenue, bank_transfer, payment_link, cash
  gateway_order text,
  gateway_ref text,
  paid_at timestamptz,
  recorded_by text,
  link_url text                          -- optional payment link set by staff (USD countries)
);

create table if not exists public.updates (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  author_id uuid references auth.users (id),
  author_name text,
  scope text not null check (scope in ('cohort', 'school', 'booking')),
  cohort_id uuid references public.cohorts (id) on delete cascade,
  school_id uuid references public.schools (id) on delete cascade,
  booking_id uuid references public.bookings (id) on delete cascade,
  audience text not null default 'all' check (audience in ('all', 'payment_due', 'documents_missing')),
  title text not null,
  body text not null
);

create index if not exists bookings_parent_idx on public.bookings (parent_id);
create index if not exists bookings_school_idx on public.bookings (school_id);
create index if not exists bookings_cohort_idx on public.bookings (cohort_id);
create index if not exists payments_booking_idx on public.payments (booking_id);
create index if not exists students_parent_idx on public.students (parent_id);

-- Helper functions (security definer so policies stay simple and fast) -----------
create or replace function public.my_school_ids() returns setof uuid
language sql stable security definer set search_path = public as $$
  select school_id from public.school_members where user_id = auth.uid();
$$;

create or replace function public.can_see_booking(b uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select public.is_admin() or exists (
    select 1 from public.bookings k
    left join public.students s on s.id = k.student_id
    where k.id = b and (k.parent_id = auth.uid() or s.user_id = auth.uid())
  );
$$;

create or replace function public.owns_booking(b uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.bookings where id = b and parent_id = auth.uid() and status <> 'cancelled');
$$;

-- New sign-ups: create the profile, link student logins, create school accounts ----
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  meta jsonb := coalesce(new.raw_user_meta_data, '{}');
  r text := coalesce(meta ->> 'role', 'parent');
  sid uuid;
begin
  if r not in ('parent', 'student', 'school') then r := 'parent'; end if;
  insert into public.profiles (id, role, full_name, phone, country)
  values (new.id, r, coalesce(meta ->> 'full_name', ''), meta ->> 'phone', coalesce(meta ->> 'country', 'INTL'))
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

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

-- Look up a school by its join code without exposing the schools table
create or replace function public.school_by_code(code text) returns table (id uuid, name text)
language sql stable security definer set search_path = public as $$
  select id, name from public.schools where join_code = upper(trim(code)) and status = 'approved';
$$;

-- Book a place: checks capacity and country, creates the payment schedule ---------
create or replace function public.book_place(p_student uuid, p_cohort uuid) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  c public.cohorts;
  s public.students;
  taken int;
  bid uuid;
  item jsonb;
  i int := 0;
begin
  select * into s from public.students where id = p_student and parent_id = auth.uid();
  if not found then raise exception 'Student not found'; end if;
  select * into c from public.cohorts where id = p_cohort and status = 'open';
  if not found then raise exception 'This cohort is not open for booking'; end if;
  select count(*) into taken from public.bookings where cohort_id = c.id and status in ('reserved', 'confirmed');
  if taken >= c.capacity then raise exception 'This cohort is full'; end if;

  insert into public.bookings (student_id, parent_id, cohort_id, school_id, currency, total)
  values (s.id, auth.uid(), c.id, s.school_id, c.currency, c.fee)
  returning id into bid;

  for item in select * from jsonb_array_elements(c.schedule) loop
    insert into public.payments (booking_id, label, amount, currency, due_date, sort)
    values (bid, item ->> 'label', (item ->> 'amount')::numeric, c.currency, nullif(item ->> 'due', '')::date, i);
    i := i + 1;
  end loop;
  if i = 0 then
    insert into public.payments (booking_id, label, amount, currency, sort) values (bid, 'Full payment', c.fee, c.currency, 0);
  end if;
  return bid;
end $$;

-- Seats taken per cohort, for "places remaining" (no personal data)
create or replace function public.cohort_seats() returns table (cohort_id uuid, taken bigint)
language sql stable security definer set search_path = public as $$
  select cohort_id, count(*) from public.bookings where status in ('reserved', 'confirmed') group by cohort_id;
$$;

-- What a school coordinator may see about their students: progress only, never medical answers or files
create or replace function public.school_tracker(p_school uuid)
returns table (booking_id uuid, ref text, student text, grade text, cohort text, destination text, status text, visa_status text,
               paid numeric, total numeric, currency text, payments_due bigint, docs_done bigint, forms_done bigint, parent_name text, parent_phone text)
language sql stable security definer set search_path = public as $$
  select k.id, k.ref, s.full_name, s.grade, c.name, c.destination_slug, k.status, k.visa_status,
         coalesce((select sum(amount) from payments p where p.booking_id = k.id and p.status = 'paid'), 0),
         k.total, k.currency,
         (select count(*) from payments p where p.booking_id = k.id and p.status = 'due' and coalesce(p.due_date, current_date) <= current_date + 7),
         (select count(distinct kind) from documents d where d.booking_id = k.id and d.kind in ('passport', 'photo', 'local') and d.status <> 'rejected'),
         (select count(*) from signatures g where g.booking_id = k.id),
         pr.full_name, pr.phone
  from bookings k
  join students s on s.id = k.student_id
  join cohorts c on c.id = k.cohort_id
  left join profiles pr on pr.id = k.parent_id
  where k.school_id = p_school and k.status <> 'cancelled' and p_school in (select public.my_school_ids());
$$;

-- Only staff may change someone's role, a school's approval or its join code
create or replace function public.protect_fields() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if public.is_admin() or auth.uid() is null then return new; end if;
  if tg_table_name = 'profiles' then
    if to_jsonb(new) ->> 'role' is distinct from to_jsonb(old) ->> 'role' then raise exception 'Role cannot be changed'; end if;
  elsif tg_table_name = 'schools' then
    if to_jsonb(new) ->> 'status' is distinct from to_jsonb(old) ->> 'status' or to_jsonb(new) ->> 'join_code' is distinct from to_jsonb(old) ->> 'join_code' then
      raise exception 'Only Univantage staff can change this';
    end if;
  end if;
  return new;
end $$;
drop trigger if exists protect_profiles on public.profiles;
create trigger protect_profiles before update on public.profiles for each row execute function public.protect_fields();
drop trigger if exists protect_schools on public.schools;
create trigger protect_schools before update on public.schools for each row execute function public.protect_fields();

-- Row level security ------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.schools enable row level security;
alter table public.school_members enable row level security;
alter table public.students enable row level security;
alter table public.cohorts enable row level security;
alter table public.bookings enable row level security;
alter table public.documents enable row level security;
alter table public.signatures enable row level security;
alter table public.payments enable row level security;
alter table public.updates enable row level security;

drop policy if exists "own profile" on public.profiles;
create policy "own profile" on public.profiles for select using (id = auth.uid() or public.is_admin());
drop policy if exists "update own profile" on public.profiles;
create policy "update own profile" on public.profiles for update using (id = auth.uid()) with check (id = auth.uid());
drop policy if exists "admins manage profiles" on public.profiles;
create policy "admins manage profiles" on public.profiles for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "members see school" on public.schools;
create policy "members see school" on public.schools for select using (id in (select public.my_school_ids()) or public.is_admin());
drop policy if exists "coordinators edit school" on public.schools;
create policy "coordinators edit school" on public.schools for update using (id in (select public.my_school_ids())) with check (id in (select public.my_school_ids()));
drop policy if exists "admins manage schools" on public.schools;
create policy "admins manage schools" on public.schools for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "see own membership" on public.school_members;
create policy "see own membership" on public.school_members for select using (user_id = auth.uid() or public.is_admin());
drop policy if exists "admins manage members" on public.school_members;
create policy "admins manage members" on public.school_members for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "parents manage children" on public.students;
create policy "parents manage children" on public.students for all using (parent_id = auth.uid()) with check (parent_id = auth.uid());
drop policy if exists "students see themselves" on public.students;
create policy "students see themselves" on public.students for select using (user_id = auth.uid());
drop policy if exists "admins manage students" on public.students;
create policy "admins manage students" on public.students for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "anyone sees open cohorts" on public.cohorts;
create policy "anyone sees open cohorts" on public.cohorts for select using (status <> 'draft' or public.is_admin());
drop policy if exists "admins manage cohorts" on public.cohorts;
create policy "admins manage cohorts" on public.cohorts for all using (public.is_admin()) with check (public.is_admin());

-- Bookings are created only through book_place(); families read their own
drop policy if exists "families see bookings" on public.bookings;
create policy "families see bookings" on public.bookings for select using (public.can_see_booking(id));
drop policy if exists "admins manage bookings" on public.bookings;
create policy "admins manage bookings" on public.bookings for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "families see documents" on public.documents;
create policy "families see documents" on public.documents for select using (public.can_see_booking(booking_id));
drop policy if exists "parents add documents" on public.documents;
create policy "parents add documents" on public.documents for insert with check (public.owns_booking(booking_id) and status = 'uploaded' and review_note is null);
drop policy if exists "parents remove unverified documents" on public.documents;
create policy "parents remove unverified documents" on public.documents for delete using (public.owns_booking(booking_id) and status <> 'verified');
drop policy if exists "admins manage documents" on public.documents;
create policy "admins manage documents" on public.documents for all using (public.is_admin()) with check (public.is_admin());

-- Signatures are written by the server (with IP and hash); families can read theirs
drop policy if exists "families see signatures" on public.signatures;
create policy "families see signatures" on public.signatures for select using (public.can_see_booking(booking_id));
drop policy if exists "admins manage signatures" on public.signatures;
create policy "admins manage signatures" on public.signatures for all using (public.is_admin()) with check (public.is_admin());

-- Payments are marked paid only by the server (gateway callbacks) or by staff
drop policy if exists "families see payments" on public.payments;
create policy "families see payments" on public.payments for select using (public.can_see_booking(booking_id));
drop policy if exists "admins manage payments" on public.payments;
create policy "admins manage payments" on public.payments for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "families see updates" on public.updates;
create policy "families see updates" on public.updates for select using (
  public.is_admin()
  or (scope = 'booking' and public.can_see_booking(booking_id))
  or (scope = 'cohort' and exists (select 1 from public.bookings k where k.cohort_id = updates.cohort_id and public.can_see_booking(k.id)))
  or (scope = 'school' and (school_id in (select public.my_school_ids()) or exists (select 1 from public.bookings k where k.school_id = updates.school_id and public.can_see_booking(k.id))))
);
drop policy if exists "schools post updates" on public.updates;
create policy "schools post updates" on public.updates for insert with check (scope = 'school' and school_id in (select public.my_school_ids()) and author_id = auth.uid());
drop policy if exists "admins manage updates" on public.updates;
create policy "admins manage updates" on public.updates for all using (public.is_admin()) with check (public.is_admin());

-- Private bucket for passports and photos ----------------------------------------
insert into storage.buckets (id, name, public) values ('documents', 'documents', false)
on conflict (id) do update set public = false;

drop policy if exists "parents upload documents" on storage.objects;
create policy "parents upload documents" on storage.objects for insert to authenticated
  with check (bucket_id = 'documents' and public.owns_booking(((storage.foldername(name))[1])::uuid));
drop policy if exists "families read documents" on storage.objects;
create policy "families read documents" on storage.objects for select to authenticated
  using (bucket_id = 'documents' and public.can_see_booking(((storage.foldername(name))[1])::uuid));
drop policy if exists "parents delete documents" on storage.objects;
create policy "parents delete documents" on storage.objects for delete to authenticated
  using (bucket_id = 'documents' and public.owns_booking(((storage.foldername(name))[1])::uuid));
drop policy if exists "admins manage document files" on storage.objects;
create policy "admins manage document files" on storage.objects for all to authenticated
  using (bucket_id = 'documents' and public.is_admin()) with check (bucket_id = 'documents' and public.is_admin());
