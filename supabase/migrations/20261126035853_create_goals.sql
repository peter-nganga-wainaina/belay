-- Goals and their steps ("camps" on the mountain). Steps are an ordered list; the current
-- camp is the lowest step not yet done, and done steps always sit below it. Those rules are
-- kept here in the database: steps change only through the functions below, never by
-- direct writes. Partner read access to shared goals arrives in Milestone 3.

create table public.goals (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null check (length(trim(title)) > 0),
  shared boolean not null default false,
  -- Seeds the mountain's jagged ridge so a goal's mountain looks the same every time.
  seed int not null default floor(random() * 2147483647)::int,
  created_at timestamptz not null default now(),
  -- Set when the last step is done; cleared if a new step is added afterwards.
  completed_at timestamptz
);

create index goals_owner_id_idx on public.goals (owner_id);

alter table public.goals enable row level security;

create policy "Owners can read their own goals"
  on public.goals for select to authenticated
  using (owner_id = (select auth.uid()));

create policy "Owners can change their own goals"
  on public.goals for update to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

create policy "Owners can delete their own goals"
  on public.goals for delete to authenticated
  using (owner_id = (select auth.uid()));

-- Goals are created with their first step by create_goal(). Only the title and sharing
-- can be changed directly; the seed and completion are the database's to manage.
revoke insert, update on public.goals from anon, authenticated;
grant update (title, shared) on public.goals to authenticated;

create table public.goal_steps (
  id uuid primary key default gen_random_uuid(),
  goal_id uuid not null references public.goals (id) on delete cascade,
  title text not null check (length(trim(title)) > 0),
  -- 0 is the first camp at the bottom; positions are always 0..n-1 with no gaps.
  position int not null check (position >= 0),
  done_at timestamptz,
  -- Deferred so a reorder can shift several positions within one transaction.
  constraint goal_steps_position_unique unique (goal_id, position) deferrable initially deferred
);

alter table public.goal_steps enable row level security;

-- The subquery on goals runs under goals' own policy, so it only finds the user's goals.
create policy "Owners can read their goals' steps"
  on public.goal_steps for select to authenticated
  using (exists (select 1 from public.goals where goals.id = goal_id));

revoke insert, update, delete on public.goal_steps from anon, authenticated;

-- Helpers for the functions below. Not callable by clients.
create schema private;

create function private.lock_own_goal(target_goal_id uuid) returns void
language plpgsql set search_path = '' as $$
begin
  perform 1 from public.goals
  where id = target_goal_id and owner_id = (select auth.uid())
  for update;
  if not found then
    raise exception 'Goal not found' using errcode = 'P0002';
  end if;
end;
$$;

-- Done steps are always the lowest ones, so their count is the current camp's position.
create function private.current_position(target_goal_id uuid) returns int
language sql stable set search_path = '' as $$
  select count(*)::int from public.goal_steps
  where goal_id = target_goal_id and done_at is not null;
$$;

create function private.step_count(target_goal_id uuid) returns int
language sql stable set search_path = '' as $$
  select count(*)::int from public.goal_steps where goal_id = target_goal_id;
$$;

create function private.update_completion(target_goal_id uuid) returns void
language sql set search_path = '' as $$
  update public.goals
  set completed_at = case
    when exists (
      select 1 from public.goal_steps where goal_id = target_goal_id and done_at is null
    ) then null
    else coalesce(completed_at, now())
  end
  where id = target_goal_id;
$$;

-- Finds a step and locks its goal, failing the same way whether the step doesn't exist or
-- belongs to someone else.
create function private.lock_own_step(target_step_id uuid) returns public.goal_steps
language plpgsql set search_path = '' as $$
declare
  step public.goal_steps;
begin
  select * into step from public.goal_steps where id = target_step_id;
  if not found then
    raise exception 'Step not found' using errcode = 'P0002';
  end if;
  perform private.lock_own_goal(step.goal_id);
  return step;
end;
$$;

-- The functions clients call. Security definer, because clients can't write steps
-- directly; each one checks the caller owns the goal before changing anything.

create function public.create_goal(goal_title text, is_shared boolean, first_step_title text)
returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  new_goal_id uuid;
begin
  if (select auth.uid()) is null then
    raise exception 'Not signed in' using errcode = '42501';
  end if;
  insert into public.goals (owner_id, title, shared)
  values ((select auth.uid()), goal_title, is_shared)
  returning id into new_goal_id;
  insert into public.goal_steps (goal_id, title, position)
  values (new_goal_id, first_step_title, 0);
  return new_goal_id;
end;
$$;

-- at_index: where the new step goes, 0 being the bottom. Null means last. Anything below
-- the current camp is moved up to the current camp ("Next camp").
create function public.add_goal_step(target_goal_id uuid, step_title text, at_index int default null)
returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  total int;
  target int;
  new_step_id uuid;
begin
  perform private.lock_own_goal(target_goal_id);
  total := private.step_count(target_goal_id);
  target := greatest(
    private.current_position(target_goal_id),
    least(coalesce(at_index, total), total)
  );
  update public.goal_steps set position = position + 1
  where goal_id = target_goal_id and position >= target;
  insert into public.goal_steps (goal_id, title, position)
  values (target_goal_id, step_title, target)
  returning id into new_step_id;
  perform private.update_completion(target_goal_id);
  return new_step_id;
end;
$$;

-- direction: -1 moves the step one camp lower (earlier), 1 one camp higher (later).
create function public.move_goal_step(target_step_id uuid, direction int) returns void
language plpgsql security definer set search_path = '' as $$
declare
  step public.goal_steps;
  target int;
begin
  if direction not in (-1, 1) then
    raise exception 'Direction must be -1 (lower) or 1 (higher)' using errcode = '22023';
  end if;
  step := private.lock_own_step(target_step_id);
  if step.done_at is not null then
    raise exception 'Done camps cannot move' using errcode = 'P0001';
  end if;
  target := step.position + direction;
  if target < private.current_position(step.goal_id) or target >= private.step_count(step.goal_id) then
    raise exception 'A camp cannot move below the current camp or past the last one'
      using errcode = 'P0001';
  end if;
  update public.goal_steps set position = step.position
  where goal_id = step.goal_id and position = target;
  update public.goal_steps set position = target where id = step.id;
end;
$$;

create function public.remove_goal_step(target_step_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  step public.goal_steps;
begin
  step := private.lock_own_step(target_step_id);
  if step.done_at is not null then
    raise exception 'Done camps cannot be removed' using errcode = 'P0001';
  end if;
  if private.step_count(step.goal_id) <= 1 then
    raise exception 'A goal needs at least one camp' using errcode = 'P0001';
  end if;
  delete from public.goal_steps where id = step.id;
  update public.goal_steps set position = position - 1
  where goal_id = step.goal_id and position > step.position;
  perform private.update_completion(step.goal_id);
end;
$$;

-- Only the current camp can be completed; completing it again changes nothing.
create function public.complete_goal_step(target_step_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  step public.goal_steps;
begin
  step := private.lock_own_step(target_step_id);
  if step.done_at is not null then
    return;
  end if;
  if step.position <> private.current_position(step.goal_id) then
    raise exception 'Only the current camp can be completed' using errcode = 'P0001';
  end if;
  update public.goal_steps set done_at = now() where id = step.id;
  perform private.update_completion(step.goal_id);
end;
$$;

revoke execute on all functions in schema private from public, anon, authenticated;
revoke execute on function
  public.create_goal(text, boolean, text),
  public.add_goal_step(uuid, text, int),
  public.move_goal_step(uuid, int),
  public.remove_goal_step(uuid),
  public.complete_goal_step(uuid)
from public, anon;
grant execute on function
  public.create_goal(text, boolean, text),
  public.add_goal_step(uuid, text, int),
  public.move_goal_step(uuid, int),
  public.remove_goal_step(uuid),
  public.complete_goal_step(uuid)
to authenticated;
