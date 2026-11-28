-- Who may touch each table, written out rather than left to Supabase's default grants: a hosted
-- project can be created without them, and they hand signed-out callers far more than the app
-- needs. Column-level update grants from earlier migrations stay as they are.

-- Signed-out callers may read, and Row Level Security leaves them nothing to see.
revoke all on public.tasks, public.profiles, public.habits, public.habit_logs,
  public.goals, public.goal_steps, public.rest_days from anon;
grant select on public.tasks, public.profiles, public.habits, public.habit_logs,
  public.goals, public.goal_steps, public.rest_days to anon;

-- TRUNCATE skips Row Level Security; TRIGGER and REFERENCES are never needed by the app.
revoke truncate, trigger, references on public.tasks, public.profiles, public.habits,
  public.habit_logs, public.goals, public.goal_steps, public.rest_days from authenticated;

-- What signed-in users may do, table by table; Row Level Security decides which rows.
grant select, insert, delete on public.tasks to authenticated;
grant select, insert, delete on public.profiles to authenticated;
grant select, insert on public.habits to authenticated;
grant select, insert, update, delete on public.habit_logs to authenticated;
grant select, delete on public.goals to authenticated;
grant select on public.goal_steps, public.rest_days to authenticated;
