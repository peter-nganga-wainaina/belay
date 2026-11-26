-- Daily habits and the days they were done. A day is a calendar date in the habit owner's
-- time zone (profiles.time_zone), so two users far apart in time each log their own today.
-- Partner read access to shared habits arrives with partnerships in Milestone 3.
create table public.habits (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null check (length(trim(title)) > 0),
  -- How long it usually takes, shown as "20 min". Optional.
  minutes int check (minutes between 1 and 1440),
  -- Daily reminder, local time in the owner's time zone. Also orders the Every day list.
  remind_at time not null default '19:00',
  shared boolean not null default false,
  -- Archived habits stop counting towards streaks but keep their history.
  archived_at timestamptz,
  -- Not in the spec's data model; gives habits with the same reminder time a stable order.
  created_at timestamptz not null default now()
);

create index habits_owner_id_idx on public.habits (owner_id);

alter table public.habits enable row level security;

create policy "Owners can read their own habits"
  on public.habits for select to authenticated
  using (owner_id = (select auth.uid()));

create policy "Owners can add their own habits"
  on public.habits for insert to authenticated
  with check (owner_id = (select auth.uid()));

create policy "Owners can change their own habits"
  on public.habits for update to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

create policy "Owners can delete their own habits"
  on public.habits for delete to authenticated
  using (owner_id = (select auth.uid()));

create table public.habit_logs (
  habit_id uuid not null references public.habits (id) on delete cascade,
  day date not null,
  created_at timestamptz not null default now(),
  primary key (habit_id, day)
);

alter table public.habit_logs enable row level security;

-- The subqueries on habits run under habits' own policies, so they only ever find the
-- signed-in user's habits.
create policy "Owners can read their habits' logs"
  on public.habit_logs for select to authenticated
  using (exists (select 1 from public.habits where habits.id = habit_id));

create policy "Owners can log their habits up to today"
  on public.habit_logs for insert to authenticated
  with check (
    exists (select 1 from public.habits where habits.id = habit_id)
    -- No logging days that haven't started yet in the owner's time zone.
    and day <= (
      select (now() at time zone profiles.time_zone)::date
      from public.profiles
      where profiles.id = (select auth.uid())
    )
  );

-- Logs are never edited: a day is either logged or not.
create policy "Owners can remove their habits' logs"
  on public.habit_logs for delete to authenticated
  using (exists (select 1 from public.habits where habits.id = habit_id));
