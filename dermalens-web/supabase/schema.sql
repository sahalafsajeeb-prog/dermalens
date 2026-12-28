-- DermaLens accounts. Paste the whole file into Supabase > SQL Editor and run it once.
-- Safe to run again. Row level security means each person can only reach their own rows.
-- Photos taken for a face scan are never stored here; only the profile photo a person chooses.

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default '' check (char_length(full_name) <= 80),
  avatar_updated_at timestamptz,
  details jsonb check (pg_column_size(details) < 8000),
  preferences jsonb check (pg_column_size(preferences) < 4000),
  routine_started_at date,
  email_updates boolean not null default false,
  emailed_day integer,
  created_at timestamptz not null default now()
);

create table if not exists public.records (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id text not null check (char_length(id) <= 80),
  data jsonb not null check (pg_column_size(data) < 20000),
  created_at timestamptz not null default now(),
  primary key (user_id, id)
);

create table if not exists public.checkins (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  routine_started_at date not null,
  day integer not null check (day between 0 and 3660),
  followed text not null check (followed in ('most', 'some', 'stopped')),
  feel text not null check (feel in ('comfortable', 'same', 'irritated')),
  note text not null default '' check (char_length(note) <= 300),
  created_at timestamptz not null default now(),
  primary key (user_id, routine_started_at, day)
);

alter table public.profiles enable row level security;
alter table public.records enable row level security;
alter table public.checkins enable row level security;

revoke all on public.profiles, public.records, public.checkins from anon;
grant select, insert, update, delete on public.profiles, public.records, public.checkins to authenticated, service_role;

drop policy if exists "own profile" on public.profiles;
create policy "own profile" on public.profiles for all to authenticated
  using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

drop policy if exists "own records" on public.records;
create policy "own records" on public.records for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

drop policy if exists "own checkins" on public.checkins;
create policy "own checkins" on public.checkins for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- Private bucket: each profile photo lives at <user id>/avatar.jpg
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', false, 1048576, array['image/jpeg'])
on conflict (id) do update
  set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "own avatar" on storage.objects;
create policy "own avatar" on storage.objects for all to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
