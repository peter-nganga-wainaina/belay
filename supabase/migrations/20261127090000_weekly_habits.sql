-- Weekly habits (2.8d): a habit can repeat a number of times a week instead of every day.
-- Null means every day; 7 a week would be every day too, so weekly targets are 1 to 6.
alter table public.habits
  add column times_per_week int check (times_per_week between 1 and 6);

-- Weekly habits have their own "2 of 4 this week" progress and never touch the day streak.
-- How often a habit repeats can't be changed after it is added: switching between daily and
-- weekly would rewrite which past days it counted towards the streak. The column is left
-- out of the update grant from 2.8c on purpose.

create or replace function private.habit_day_status(target_user uuid, target_day date, time_zone text)
returns text
language sql stable set search_path = '' as $$
  with active as (
    select habit.id from public.habits habit
    where habit.owner_id = target_user
      and habit.times_per_week is null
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
