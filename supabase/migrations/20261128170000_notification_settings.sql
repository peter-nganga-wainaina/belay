-- Notification settings, one row per user: daily habit reminders on or off, the evening
-- check-in time and quiet hours, all in the user's own time zone. Kept apart from profiles
-- because partners can read profiles, and these are only the user's business. The push sender
-- (an Edge Function with the service role) reads quiet hours from here.

create table public.notification_settings (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  reminders_on boolean not null default true,
  check_in_at time not null default '20:00',
  quiet_start time not null default '22:00',
  quiet_end time not null default '07:00',
  -- Quiet hours may run past midnight (22:00 to 07:00); equal ends would mean no length at all.
  constraint quiet_hours_have_length check (quiet_start <> quiet_end)
);

alter table public.notification_settings enable row level security;

create policy "Users can read their own notification settings"
  on public.notification_settings for select to authenticated
  using (user_id = (select auth.uid()));

create policy "Users can change their own notification settings"
  on public.notification_settings for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

revoke all on public.notification_settings from anon, authenticated;
grant select on public.notification_settings to anon, authenticated;
grant update (reminders_on, check_in_at, quiet_start, quiet_end)
  on public.notification_settings to authenticated;

-- Every profile gets its settings, so the defaults live only in the column defaults above.
create function private.create_notification_settings() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.notification_settings (user_id) values (new.id);
  return new;
end;
$$;

revoke execute on function private.create_notification_settings() from public;

create trigger on_profile_created
  after insert on public.profiles
  for each row execute function private.create_notification_settings();

insert into public.notification_settings (user_id) select id from public.profiles;
