-- XP is worked out from what's done rather than stored: 10 for each habit tick, finished to-do and
-- finished camp, over all time, so undoing something takes its XP back. Counted here because
-- the app only loads recent ticks and to-dos.
--
-- Security invoker: Row Level Security still applies, and the owner checks keep the partner's
-- shared things (which the user can read) out of the count.
create function public.my_xp() returns integer
language sql stable security invoker set search_path = '' as $$
  select 10 * (
    (select count(*)
     from public.habit_logs
     join public.habits on habits.id = habit_logs.habit_id
     where habits.owner_id = auth.uid())
    + (select count(*)
       from public.tasks
       where tasks.owner_id = auth.uid() and tasks.done_at is not null)
    + (select count(*)
       from public.goal_steps
       join public.goals on goals.id = goal_steps.goal_id
       where goals.owner_id = auth.uid() and goal_steps.done_at is not null)
  )::integer;
$$;

revoke execute on function public.my_xp() from public, anon;
grant execute on function public.my_xp() to authenticated;
