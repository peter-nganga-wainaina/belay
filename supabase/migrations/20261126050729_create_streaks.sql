-- Streaks. A day counts when every habit active that day has a log for it (days in the
-- owner's time zone). A missed day is covered by a rest day while the week (Monday to
-- Sunday) still has one left, so it doesn't break the streak; a rest day keeps the streak
-- going without adding to it. Rest days are stored once used, so changing the weekly
-- allowance later doesn't rewrite history.

create table public.rest_days (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  day date not null,
  primary key (user_id, day)
);

alter table public.rest_days enable row level security;

create policy "Users can read their own rest days"
  on public.rest_days for select to authenticated
  using (user_id = (select auth.uid()));

-- Only refresh_my_streak() writes rest days.
revoke insert, update, delete on public.rest_days from anon, authenticated;

-- 'none' when no habit was active that day, 'done' when every active habit was logged,
-- otherwise 'missed'.
create function private.habit_day_status(target_user uuid, target_day date, time_zone text)
returns text
language sql stable set search_path = '' as $$
  with active as (
    select habit.id from public.habits habit
    where habit.owner_id = target_user
      and (habit.created_at at time zone time_zone)::date <= target_day
      and (habit.archived_at is null or (habit.archived_at at time zone time_zone)::date > target_day)
  )
  select case
    when not exists (select 1 from active) then 'none'
    when not exists (
      select 1 from active
      where not exists (
        select 1 from public.habit_logs log where log.habit_id = active.id and log.day = target_day
      )
    ) then 'done'
    else 'missed'
  end;
$$;

create function private.rest_days_used_in_week(target_user uuid, any_day date) returns int
language sql stable set search_path = '' as $$
  select count(*)::int from public.rest_days
  where user_id = target_user and date_trunc('week', day) = date_trunc('week', any_day);
$$;

-- Settles the caller's rest days and reports their streak:
--   { "streak": 4, "restDaysLeft": 1, "days": [{ "day": "2026-03-01", "state": "done" }, ...] }
-- `days` is the last 7 days ending today; state is done, rest, missed, none (no habits
-- yet) or, for today only, open. Walking back from yesterday, each missed day uses a rest
-- day if its week has one left; the first missed day without one ends the streak. A day
-- that was covered but has since been logged gets its rest day back.
create function public.refresh_my_streak() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := (select auth.uid());
  zone text;
  allowance int;
  today date;
  walk_day date;
  status text;
  streak int := 0;
  recent jsonb := '[]'::jsonb;
  state text;
begin
  if me is null then
    raise exception 'Not signed in' using errcode = '42501';
  end if;
  -- Locking the profile keeps two refreshes at once from both spending the same rest day.
  select time_zone, rest_days_per_week into zone, allowance
  from public.profiles where id = me for update;
  today := (now() at time zone zone)::date;

  if private.habit_day_status(me, today, zone) = 'done' then
    streak := 1;
  end if;

  walk_day := today - 1;
  loop
    status := private.habit_day_status(me, walk_day, zone);
    exit when status = 'none';
    if status = 'done' then
      delete from public.rest_days where user_id = me and day = walk_day;
      streak := streak + 1;
    elsif not exists (select 1 from public.rest_days where user_id = me and day = walk_day) then
      exit when private.rest_days_used_in_week(me, walk_day) >= allowance;
      insert into public.rest_days (user_id, day) values (me, walk_day);
    end if;
    walk_day := walk_day - 1;
  end loop;

  for offset_days in reverse 6..0 loop
    walk_day := today - offset_days;
    status := private.habit_day_status(me, walk_day, zone);
    state := case
      when status = 'done' then 'done'
      when status = 'none' then 'none'
      when walk_day = today then 'open'
      when exists (select 1 from public.rest_days where user_id = me and day = walk_day) then 'rest'
      else 'missed'
    end;
    recent := recent || jsonb_build_object('day', walk_day, 'state', state);
  end loop;

  return jsonb_build_object(
    'streak', streak,
    'restDaysLeft', greatest(0, allowance - private.rest_days_used_in_week(me, today)),
    'days', recent
  );
end;
$$;

revoke execute on function private.habit_day_status(uuid, date, text) from public, anon, authenticated;
revoke execute on function private.rest_days_used_in_week(uuid, date) from public, anon, authenticated;
revoke execute on function public.refresh_my_streak() from public, anon;
grant execute on function public.refresh_my_streak() to authenticated;
