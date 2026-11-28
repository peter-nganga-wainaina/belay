-- Partners can read each other's shared goals, habits and to-dos, with the camps and logs of
-- shared ones (the camp and log read policies follow whichever goals and habits are visible).
-- Private goals show to the partner only as a count.

create policy "Partners can read shared goals"
  on public.goals for select to authenticated
  using (shared and owner_id = (select private.partner_id()));

create policy "Partners can read shared habits"
  on public.habits for select to authenticated
  using (shared and owner_id = (select private.partner_id()));

create policy "Partners can read shared to-dos"
  on public.tasks for select to authenticated
  using (shared and owner_id = (select private.partner_id()));

-- Security definer, because the partner can't read private goals; it returns only how many.
create function public.partner_private_goal_count() returns int
language sql stable security definer set search_path = '' as $$
  select count(*)::int from public.goals
  where not shared and owner_id = private.partner_id();
$$;

revoke execute on function public.partner_private_goal_count() from public, anon;
grant execute on function public.partner_private_goal_count() to authenticated;
