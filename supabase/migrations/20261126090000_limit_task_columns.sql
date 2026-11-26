-- Editing a to-do (2.8c) changes its title, due date and sharing, and checking it off sets
-- done_at. Nothing else on a task is the user's to change, so only those columns can be updated.
revoke update on public.tasks from anon, authenticated;
grant update (title, due_date, shared, done_at) on public.tasks to authenticated;
