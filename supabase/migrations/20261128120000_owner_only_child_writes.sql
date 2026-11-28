-- Camp and log writes used to check only that the parent goal or habit was visible, which meant
-- "owned" while only owners could see them. Partners can now see shared ones, so each write
-- checks the owner explicitly.

drop policy "Owners can rename their goals' steps" on public.goal_steps;
create policy "Owners can rename their goals' steps"
  on public.goal_steps for update to authenticated
  using (exists (
    select 1 from public.goals where goals.id = goal_id and goals.owner_id = (select auth.uid())
  ))
  with check (exists (
    select 1 from public.goals where goals.id = goal_id and goals.owner_id = (select auth.uid())
  ));

drop policy "Owners can log their habits up to today" on public.habit_logs;
create policy "Owners can log their habits up to today"
  on public.habit_logs for insert to authenticated
  with check (
    exists (
      select 1 from public.habits
      where habits.id = habit_id and habits.owner_id = (select auth.uid())
    )
    -- No logging days that haven't started yet in the owner's time zone.
    and day <= (
      select (now() at time zone profiles.time_zone)::date
      from public.profiles
      where profiles.id = (select auth.uid())
    )
  );

drop policy "Owners can remove their habits' logs" on public.habit_logs;
create policy "Owners can remove their habits' logs"
  on public.habit_logs for delete to authenticated
  using (exists (
    select 1 from public.habits
    where habits.id = habit_id and habits.owner_id = (select auth.uid())
  ));
