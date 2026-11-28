-- Live updates. Realtime streams changes to these tables to signed-in users, checking each insert
-- and update against the listener's Row Level Security, so a partner hears only about shared
-- things. The app uses a change only as a signal to refetch.
--
-- Realtime can't check deletes against RLS (the row is gone), so a delete reaches every listener
-- with the deleted row's id and nothing else. Ids carry no content.
alter publication supabase_realtime add table
  public.activity,
  public.reactions,
  public.goals,
  public.goal_steps,
  public.habits,
  public.habit_logs,
  public.tasks,
  public.partnerships,
  public.profiles;
