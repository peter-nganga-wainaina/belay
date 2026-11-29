-- Pushes to the partner when activity is saved: nudges, cheers, camps, summits and shared to-dos.
-- Habit ticks and done days aren't pushed; the partner sees them in the feed when they next open
-- the app. Nothing is pushed in the partner's quiet hours, and it isn't sent later either: it's
-- still in the feed. Activity is only recorded for shared items, so a push never names a private
-- one.
--
-- The database posts straight to the Expo Push API with pg_net, after the activity's transaction
-- commits. Expo needs no key for this, so no secret is stored anywhere.

create extension if not exists pg_net;

-- The partner of `user_id` right now, if any.
create function private.partner_of(user_id uuid) returns uuid
language sql stable set search_path = '' as $$
  select case when user_a = partner_of.user_id then user_b else user_a end
  from public.partnerships
  where partner_of.user_id in (user_a, user_b) and user_b is not null;
$$;

-- Whether `local_time` falls in quiet hours, which may run past midnight (22:00 to 07:00).
create function private.is_in_quiet_hours(local_time time, quiet_start time, quiet_end time)
returns boolean language sql immutable set search_path = '' as $$
  select case when quiet_start < quiet_end
    then local_time >= quiet_start and local_time < quiet_end
    else local_time >= quiet_start or local_time < quiet_end
  end;
$$;

-- One push per phone of the actor's partner, or none.
create function private.activity_pushes(activity_id uuid)
returns table (token text, title text, body text, data jsonb)
language sql stable set search_path = '' as $$
  with entry as (
    select activity.*, profiles.name as actor_name, private.partner_of(actor_id) as recipient
    from public.activity join public.profiles on profiles.id = activity.actor_id
    where activity.id = activity_pushes.activity_id
  ),
  message as (
    select recipient,
      case kind
        when 'nudge' then actor_name || ' nudged you'
        when 'cheer' then actor_name || ' sent you a cheer'
        when 'step_done' then actor_name || ' reached camp “' || entry.text || '”'
        when 'goal_done' then actor_name || ' reached the summit of “' || entry.text || '”'
        when 'task_done' then actor_name || ' ticked off “' || entry.text || '”'
      end as title,
      case kind
        when 'nudge' then 'A small step now? Just 5 minutes counts.'
        when 'cheer' then 'Keep climbing.'
        else 'Send a cheer from Together.'
      end as body
    from entry
    where kind in ('nudge', 'cheer', 'step_done', 'goal_done', 'task_done')
  )
  select push_tokens.token, message.title, message.body, jsonb_build_object('url', '/together')
  from message
  join public.push_tokens on push_tokens.user_id = message.recipient
  join public.profiles on profiles.id = message.recipient
  join public.notification_settings on notification_settings.user_id = message.recipient
  where not private.is_in_quiet_hours(
    (now() at time zone profiles.time_zone)::time,
    notification_settings.quiet_start,
    notification_settings.quiet_end
  );
$$;

create function private.send_activity_pushes() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  messages jsonb;
begin
  select jsonb_agg(jsonb_build_object(
    'to', token, 'title', title, 'body', body, 'data', data, 'sound', 'default'
  ))
  into messages
  from private.activity_pushes(new.id);
  if messages is not null then
    perform net.http_post(
      url := 'https://exp.host/--/api/v2/push/send',
      body := messages,
      headers := '{"Content-Type": "application/json", "Accept": "application/json"}'
    );
  end if;
  return null;
exception when others then
  -- A push that can't be sent must never stop the nudge or tick it's about from being saved.
  raise warning 'Could not send pushes for activity %: %', new.id, sqlerrm;
  return null;
end;
$$;

create trigger send_activity_pushes
  after insert on public.activity
  for each row execute function private.send_activity_pushes();

revoke execute on function private.partner_of(uuid) from public;
revoke execute on function private.is_in_quiet_hours(time, time, time) from public;
revoke execute on function private.activity_pushes(uuid) from public;
revoke execute on function private.send_activity_pushes() from public;
