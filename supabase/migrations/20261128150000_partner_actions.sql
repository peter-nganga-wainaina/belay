-- Nudges and cheers. Sending one saves it as the sender's activity, addressed to their partner
-- (ref_id), so the partner sees it in the feed; Milestone 4 adds the push. One nudge per hour
-- per partner keeps a nudge from turning into nagging.

-- A nudge or cheer shows only to the partner it was sent to, not to a later partner.
drop policy "Partners can read activity about shared things" on public.activity;
create policy "Partners can read activity about shared things"
  on public.activity for select to authenticated
  using (
    actor_id = (select private.partner_id())
    and case kind
      when 'habit_done' then exists (select 1 from public.habits where habits.id = ref_id)
      when 'step_done' then exists (select 1 from public.goal_steps where goal_steps.id = ref_id)
      when 'goal_done' then exists (select 1 from public.goals where goals.id = ref_id)
      when 'task_done' then exists (select 1 from public.tasks where tasks.id = ref_id)
      when 'nudge' then ref_id = (select auth.uid())
      when 'cheer' then ref_id = (select auth.uid())
      else true
    end
  );

create function public.send_partner_action(action text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := (select auth.uid());
  partner uuid := private.partner_id();
begin
  if me is null then
    raise exception 'Not signed in' using errcode = '42501';
  end if;
  if action not in ('nudge', 'cheer') then
    raise exception 'Only a nudge or a cheer can be sent' using errcode = '22023';
  end if;
  if partner is null then
    raise exception 'No partner to send it to' using errcode = 'BL003';
  end if;

  -- Locking the sender's profile keeps two nudges at once from both getting through.
  perform 1 from public.profiles where id = me for update;
  if action = 'nudge' and exists (
    select 1 from public.activity
    where actor_id = me and kind = 'nudge' and ref_id = partner
      and created_at > now() - interval '1 hour'
  ) then
    raise exception 'Nudged less than an hour ago' using errcode = 'BL004';
  end if;

  insert into public.activity (actor_id, kind, ref_id) values (me, action, partner);
end;
$$;

revoke execute on function public.send_partner_action(text) from public, anon;
grant execute on function public.send_partner_action(text) to authenticated;
