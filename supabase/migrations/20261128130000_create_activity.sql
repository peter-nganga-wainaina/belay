-- The activity feed. Triggers record when a user finishes something shared: a habit ticked, every
-- daily habit done for a day, a camp reached, a summit, a to-do ticked. Unticking takes the entry
-- back out. Clients only read it; their partner can heart it.

create table public.activity (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid not null references auth.users (id) on delete cascade,
  kind text not null check (
    kind in ('habit_done', 'all_habits_done', 'step_done', 'goal_done', 'task_done', 'nudge', 'cheer')
  ),
  -- The habit, camp, goal or to-do it is about; none for done days, nudges and cheers.
  ref_id uuid,
  -- The item's title when it happened, so a rename later doesn't rewrite the feed.
  text text,
  -- For habit entries: the day ticked, in the owner's time zone.
  day date,
  created_at timestamptz not null default now()
);

create index activity_actor_created_idx on public.activity (actor_id, created_at desc);
create unique index activity_one_tick_per_habit_day on public.activity (ref_id, day)
  where kind = 'habit_done';
create unique index activity_one_done_day on public.activity (actor_id, day)
  where kind = 'all_habits_done';

alter table public.activity enable row level security;

create policy "Users can read their own activity"
  on public.activity for select to authenticated
  using (actor_id = (select auth.uid()));

-- The subqueries run under the partner's own read policies, so they find the item only while it
-- is shared: an item made private (or deleted) drops out of the partner's feed.
create policy "Partners can read activity about shared things"
  on public.activity for select to authenticated
  using (
    actor_id = (select private.partner_id())
    and case kind
      when 'habit_done' then exists (select 1 from public.habits where habits.id = ref_id)
      when 'step_done' then exists (select 1 from public.goal_steps where goal_steps.id = ref_id)
      when 'goal_done' then exists (select 1 from public.goals where goals.id = ref_id)
      when 'task_done' then exists (select 1 from public.tasks where tasks.id = ref_id)
      else true
    end
  );

revoke all on public.activity from anon, authenticated;
grant select on public.activity to anon, authenticated;

create table public.reactions (
  activity_id uuid not null references public.activity (id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (activity_id, user_id)
);

alter table public.reactions enable row level security;

create policy "Users can read hearts on activity they can see"
  on public.reactions for select to authenticated
  using (exists (select 1 from public.activity where activity.id = activity_id));

create policy "Partners can heart each other's activity"
  on public.reactions for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (
      select 1 from public.activity
      where activity.id = activity_id and activity.actor_id = (select private.partner_id())
    )
  );

create policy "Users can take back their own hearts"
  on public.reactions for delete to authenticated
  using (user_id = (select auth.uid()));

revoke all on public.reactions from anon, authenticated;
grant select on public.reactions to anon, authenticated;
grant insert (activity_id), delete on public.reactions to authenticated;

-- Triggers. Security definer, because clients can't write activity.

create function private.record_habit_tick() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  habit public.habits;
  zone text;
begin
  select * into habit from public.habits where id = new.habit_id;
  if habit.shared then
    insert into public.activity (actor_id, kind, ref_id, text, day)
    values (habit.owner_id, 'habit_done', habit.id, habit.title, new.day)
    on conflict do nothing;
  end if;
  select time_zone into zone from public.profiles where id = habit.owner_id;
  if private.habit_day_status(habit.owner_id, new.day, zone) = 'done' then
    insert into public.activity (actor_id, kind, day)
    values (habit.owner_id, 'all_habits_done', new.day)
    on conflict do nothing;
  end if;
  return null;
end;
$$;

create function private.record_habit_untick() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  habit public.habits;
  zone text;
begin
  select * into habit from public.habits where id = old.habit_id;
  delete from public.activity
  where kind = 'habit_done' and ref_id = old.habit_id and day = old.day;
  select time_zone into zone from public.profiles where id = habit.owner_id;
  if private.habit_day_status(habit.owner_id, old.day, zone) <> 'done' then
    delete from public.activity
    where kind = 'all_habits_done' and actor_id = habit.owner_id and day = old.day;
  end if;
  return null;
end;
$$;

create trigger record_habit_tick after insert on public.habit_logs
  for each row execute function private.record_habit_tick();
create trigger record_habit_untick after delete on public.habit_logs
  for each row execute function private.record_habit_untick();

-- The last camp records the summit instead of a camp, so the feed says it once.
create function private.record_camp_reached() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  goal public.goals;
begin
  select * into goal from public.goals where id = new.goal_id;
  if not goal.shared then
    return null;
  end if;
  if exists (select 1 from public.goal_steps where goal_id = goal.id and done_at is null) then
    insert into public.activity (actor_id, kind, ref_id, text)
    values (goal.owner_id, 'step_done', new.id, new.title);
  else
    insert into public.activity (actor_id, kind, ref_id, text)
    values (goal.owner_id, 'goal_done', goal.id, goal.title);
  end if;
  return null;
end;
$$;

create trigger record_camp_reached after update of done_at on public.goal_steps
  for each row when (old.done_at is null and new.done_at is not null)
  execute function private.record_camp_reached();

create function private.record_task_change() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.done_at is not null and new.shared then
    insert into public.activity (actor_id, kind, ref_id, text)
    values (new.owner_id, 'task_done', new.id, new.title);
  elsif new.done_at is null then
    delete from public.activity where kind = 'task_done' and ref_id = new.id;
  end if;
  return null;
end;
$$;

create trigger record_task_change after update of done_at on public.tasks
  for each row when (old.done_at is distinct from new.done_at)
  execute function private.record_task_change();

revoke execute on function private.record_habit_tick(), private.record_habit_untick(),
  private.record_camp_reached(), private.record_task_change()
  from public, anon, authenticated;
