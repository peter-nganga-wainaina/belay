-- Streak freezes, bought with XP. A freeze covers a missed day the way a rest day does, but only
-- once the week's free rest days are used, and only a day on or after the day it was bought (in
-- the owner's time zone), so one bought today can't save yesterday. It costs 200 XP and at most
-- two are held. A covered day that is later logged gets its freeze back, as rest days do.
--
-- XP stays worked out from what's done (my_xp()); spending is what freezes cost, so the balance
-- is earned minus spent. Undoing ticks after buying can't take the balance below zero.

create table public.streak_freezes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  bought_at timestamptz not null default now(),
  xp_cost int not null check (xp_cost >= 0),
  -- The day it covered, in the owner's time zone; null while it's held.
  used_on date
);

create index streak_freezes_user_id on public.streak_freezes (user_id);
create unique index streak_freezes_one_per_day on public.streak_freezes (user_id, used_on)
  where used_on is not null;

alter table public.streak_freezes enable row level security;

create policy "Users can read their own freezes"
  on public.streak_freezes for select to authenticated
  using (user_id = (select auth.uid()));

-- Only buy_streak_freeze() and the streak routine write freezes.
revoke all on public.streak_freezes from anon, authenticated;
grant select on public.streak_freezes to anon, authenticated;

create function private.freeze_cost() returns int language sql immutable as $$ select 200 $$;
create function private.max_freezes_held() returns int language sql immutable as $$ select 2 $$;

-- my_xp()'s count, for any user, so a partner's balance can be shown too.
create function private.xp_earned(target_user uuid) returns int
language sql stable set search_path = '' as $$
  select 10 * (
    (select count(*)
     from public.habit_logs
     join public.habits on habits.id = habit_logs.habit_id
     where habits.owner_id = target_user)
    + (select count(*)
       from public.tasks
       where tasks.owner_id = target_user and tasks.done_at is not null)
    + (select count(*)
       from public.goal_steps
       join public.goals on goals.id = goal_steps.goal_id
       where goals.owner_id = target_user and goal_steps.done_at is not null)
  )::int;
$$;

--   { "earned": 3640, "spent": 400, "balance": 3240, "freezesHeld": 1 }
create function private.xp_wallet(target_user uuid) returns jsonb
language sql stable set search_path = '' as $$
  with totals as (
    select
      private.xp_earned(target_user) as earned,
      (select coalesce(sum(xp_cost), 0)::int from public.streak_freezes where user_id = target_user)
        as spent,
      (select count(*)::int from public.streak_freezes where user_id = target_user and used_on is null)
        as held
  )
  select jsonb_build_object(
    'earned', earned,
    'spent', spent,
    'balance', greatest(0, earned - spent),
    'freezesHeld', held
  )
  from totals;
$$;

create function public.my_xp_wallet() returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  if (select auth.uid()) is null then
    raise exception 'Not signed in' using errcode = '42501';
  end if;
  return private.xp_wallet((select auth.uid()));
end;
$$;

-- Buys one freeze if the caller has the XP and room for it:
--   { "status": "bought" | "full" | "short", "wallet": { ...as my_xp_wallet() } }
create function public.buy_streak_freeze() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := (select auth.uid());
  wallet jsonb;
  status text;
begin
  if me is null then
    raise exception 'Not signed in' using errcode = '42501';
  end if;
  -- Locking the profile keeps two purchases at once from both spending the same XP.
  perform 1 from public.profiles where id = me for update;
  wallet := private.xp_wallet(me);
  if (wallet ->> 'freezesHeld')::int >= private.max_freezes_held() then
    status := 'full';
  elsif (wallet ->> 'balance')::int < private.freeze_cost() then
    status := 'short';
  else
    insert into public.streak_freezes (user_id, xp_cost) values (me, private.freeze_cost());
    status := 'bought';
    wallet := private.xp_wallet(me);
  end if;
  return jsonb_build_object('status', status, 'wallet', wallet);
end;
$$;

-- The streak routine, as in together_summary, now also using held freezes. Each covered day in
-- `days` says what covered it: { "day": "…", "state": "rest", "coveredBy": "restDay" | "freeze" }.
-- The state stays "rest" so apps from before freezes still show the day as covered.
create or replace function private.refresh_streak(target_user uuid) returns jsonb
language plpgsql set search_path = '' as $$
declare
  zone text;
  allowance int;
  today date;
  walk_day date;
  status text;
  streak int := 0;
  recent jsonb := '[]'::jsonb;
  state text;
  covered_by text;
  spare uuid;
begin
  -- Locking the profile keeps two refreshes at once from both spending the same rest day.
  select time_zone, rest_days_per_week into zone, allowance
  from public.profiles where id = target_user for update;
  today := (now() at time zone zone)::date;

  if private.habit_day_status(target_user, today, zone) = 'done' then
    streak := 1;
  end if;

  walk_day := today - 1;
  loop
    status := private.habit_day_status(target_user, walk_day, zone);
    exit when status = 'none';
    if status = 'done' then
      delete from public.rest_days where user_id = target_user and day = walk_day;
      update public.streak_freezes set used_on = null
      where user_id = target_user and used_on = walk_day;
      streak := streak + 1;
    elsif exists (select 1 from public.rest_days where user_id = target_user and day = walk_day)
      or exists (select 1 from public.streak_freezes where user_id = target_user and used_on = walk_day) then
      null; -- Already covered.
    elsif private.rest_days_used_in_week(target_user, walk_day) < allowance then
      insert into public.rest_days (user_id, day) values (target_user, walk_day);
    else
      select id into spare from public.streak_freezes
      where user_id = target_user and used_on is null
        and (bought_at at time zone zone)::date <= walk_day
      order by bought_at
      limit 1;
      exit when spare is null;
      update public.streak_freezes set used_on = walk_day where id = spare;
    end if;
    walk_day := walk_day - 1;
  end loop;

  for offset_days in reverse 6..0 loop
    walk_day := today - offset_days;
    status := private.habit_day_status(target_user, walk_day, zone);
    covered_by := case
      when exists (select 1 from public.rest_days where user_id = target_user and day = walk_day)
        then 'restDay'
      when exists (select 1 from public.streak_freezes where user_id = target_user and used_on = walk_day)
        then 'freeze'
    end;
    state := case
      when status = 'done' then 'done'
      when status = 'none' then 'none'
      when walk_day = today then 'open'
      when covered_by is not null then 'rest'
      else 'missed'
    end;
    recent := recent || case
      when state = 'rest' then jsonb_build_object('day', walk_day, 'state', state, 'coveredBy', covered_by)
      else jsonb_build_object('day', walk_day, 'state', state)
    end;
  end loop;

  return jsonb_build_object(
    'streak', streak,
    'restDaysLeft', greatest(0, allowance - private.rest_days_used_in_week(target_user, today)),
    'days', recent
  );
end;
$$;

-- Together's cards gain each person's XP balance. Freezes held stay private.
create or replace function private.together_card(target_user uuid) returns jsonb
language sql set search_path = '' as $$
  with profile as (
    select name, (now() at time zone time_zone)::date as today from public.profiles where id = target_user
  ),
  daily as (
    select habit.id from public.habits habit, profile
    where habit.owner_id = target_user
      and habit.times_per_week is null
      and habit.archived_at is null
  )
  select jsonb_build_object(
    'name', profile.name,
    'streak', (private.refresh_streak(target_user) ->> 'streak')::int,
    'xp', (private.xp_wallet(target_user) ->> 'balance')::int,
    'habitsDone', (
      select count(*)::int from daily
      where exists (select 1 from public.habit_logs log where log.habit_id = daily.id and log.day = profile.today)
    ),
    'habitsTotal', (select count(*)::int from daily)
  )
  from profile;
$$;

revoke execute on function private.freeze_cost(), private.max_freezes_held(),
  private.xp_earned(uuid), private.xp_wallet(uuid) from public, anon, authenticated;
revoke execute on function public.my_xp_wallet(), public.buy_streak_freeze() from public, anon;
grant execute on function public.my_xp_wallet(), public.buy_streak_freeze() to authenticated;
