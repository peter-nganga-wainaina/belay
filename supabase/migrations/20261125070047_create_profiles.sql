-- One profile per user. Days, streaks and reminders are all computed in the profile's time
-- zone, so it must be a real IANA zone name (e.g. 'Pacific/Auckland').

create function public.is_valid_time_zone(time_zone text) returns boolean
language sql stable
set search_path = ''
as $$
  select exists (select 1 from pg_catalog.pg_timezone_names where name = time_zone);
$$;

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null check (length(trim(name)) between 1 and 50),
  avatar_color text not null default '#7a4b33' check (avatar_color ~ '^#[0-9a-fA-F]{6}$'),
  time_zone text not null check (public.is_valid_time_zone(time_zone)),
  rest_days_per_week integer not null default 1 check (rest_days_per_week between 0 and 7),
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

-- No insert or delete policies: profiles are created by the sign-up trigger below and
-- removed with the user.
create policy "Users can read their own profile"
  on public.profiles for select to authenticated
  using (id = (select auth.uid()));

create policy "Users can change their own profile"
  on public.profiles for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- Runs as its owner so it can write profiles, which signing-up users cannot do directly.
create function public.create_profile_for_new_user() returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, name, time_zone)
  values (
    new.id,
    -- The app always sends both. Users created by hand (e.g. in Studio) fall back to their
    -- email name and UTC, which they can change in Settings. An invalid zone that is sent
    -- still fails the profile's check, so sign-up fails loudly rather than storing it.
    coalesce(new.raw_user_meta_data ->> 'name', split_part(new.email, '@', 1)),
    coalesce(new.raw_user_meta_data ->> 'time_zone', 'UTC')
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.create_profile_for_new_user();
