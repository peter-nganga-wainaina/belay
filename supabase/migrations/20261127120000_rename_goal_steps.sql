-- Renaming camps (2.8f). Owners can change a camp's name directly. Its order and done state
-- still change only through the step functions, which keep the camp rules.
grant update (title) on public.goal_steps to authenticated;

-- The subquery on goals runs under goals' own policy, so it only finds the user's goals.
create policy "Owners can rename their goals' steps"
  on public.goal_steps for update to authenticated
  using (exists (select 1 from public.goals where goals.id = goal_id))
  with check (exists (select 1 from public.goals where goals.id = goal_id));
