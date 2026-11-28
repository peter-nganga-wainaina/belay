-- The Together tab's cards: name, streak and today's daily habits for the user and their partner.
-- The streak routine moves into private.refresh_streak(user) unchanged, so the partner's streak
-- is settled and worked out exactly as the partner's own app would at the same moment.

create function private.refresh_streak(target_user uuid) returns jsonb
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
      streak := streak + 1;
    elsif not exists (select 1 from public.rest_days where user_id = target_user and day = walk_day) then
      exit when private.rest_days_used_in_week(target_user, walk_day) >= allowance;
      insert into public.rest_days (user_id, day) values (target_user, walk_day);
    end if;
    walk_day := walk_day - 1;
  end loop;

  for offset_days in reverse 6..0 loop
    walk_day := today - offset_days;
    status := private.habit_day_status(target_user, walk_day, zone);
    state := case
      when status = 'done' then 'done'
      when status = 'none' then 'none'
      when walk_day = today then 'open'
      when exists (select 1 from public.rest_days where user_id = target_user and day = walk_day) then 'rest'
      else 'missed'
    end;
    recent := recent || jsonb_build_object('day', walk_day, 'state', state);
  end loop;

  return jsonb_build_object(
    'streak', streak,
    'restDaysLeft', greatest(0, allowance - private.rest_days_used_in_week(target_user, today)),
    'days', recent
  );
end;
$$;

create or replace function public.refresh_my_streak() returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  if (select auth.uid()) is null then
    raise exception 'Not signed in' using errcode = '42501';
  end if;
  return private.refresh_streak((select auth.uid()));
end;
$$;

-- One card: today's daily habits in the user's own time zone, private ones counted.
create function private.together_card(target_user uuid) returns jsonb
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
    'habitsDone', (
      select count(*)::int from daily
      where exists (select 1 from public.habit_logs log where log.habit_id = daily.id and log.day = profile.today)
    ),
    'habitsTotal', (select count(*)::int from daily)
  )
  from profile;
$$;

create function public.together_summary() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  partner uuid := private.partner_id();
begin
  if (select auth.uid()) is null then
    raise exception 'Not signed in' using errcode = '42501';
  end if;
  return jsonb_build_object(
    'me', private.together_card((select auth.uid())),
    'partner', case when partner is null then null else private.together_card(partner) end
  );
end;
$$;

revoke execute on function private.refresh_streak(uuid), private.together_card(uuid)
  from public, anon, authenticated;
revoke execute on function public.together_summary() from public, anon;
grant execute on function public.together_summary() to authenticated;
