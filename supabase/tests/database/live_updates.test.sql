-- Live updates: the tables the app shows are published to Realtime, which checks every change
-- against the listener's Row Level Security. Nothing else is published.
begin;
select plan(1);

select is(
  (select array_agg(tablename::text order by tablename) from pg_publication_tables
   where pubname = 'supabase_realtime'),
  array['activity', 'goal_steps', 'goals', 'habit_logs', 'habits', 'partnerships', 'profiles',
        'reactions', 'tasks'],
  'the app''s tables are published to Realtime, and nothing else'
);

select * from finish();
rollback;
