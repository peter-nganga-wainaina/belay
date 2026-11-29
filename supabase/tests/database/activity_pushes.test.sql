-- Pushes for new activity: nudges, cheers, camps, summits and shared to-dos reach the partner's
-- phones; habit ticks don't (they wait in the feed). Nothing is pushed during the partner's quiet
-- hours. Each push goes to the Expo Push API through pg_net when the activity is saved.
begin;
select plan(17);

create temp table test_users (handle text primary key, id uuid not null default gen_random_uuid());
insert into test_users (handle) values ('alex'), ('sam'), ('casey');
grant select on test_users to public;

insert into auth.users (id, email, raw_user_meta_data)
select id, handle || '-' || id || '@test.belay',
       json_build_object('name', initcap(handle), 'time_zone', 'UTC')
from test_users;

create function pg_temp.uid(handle text) returns uuid language sql as $$
  select id from test_users where test_users.handle = uid.handle;
$$;

create function pg_temp.sign_in_as(handle text) returns void language sql as $$
  select set_config('role', 'authenticated', true),
         set_config('request.jwt.claims', json_build_object('sub', pg_temp.uid(handle), 'role', 'authenticated')::text, true);
$$;

create temp table invite (code text);
grant select, insert, delete on invite to public;

create function pg_temp.pair(inviter text, joiner text) returns void language plpgsql as $$
begin
  perform pg_temp.sign_in_as(inviter);
  delete from invite;
  insert into invite select public.create_invite();
  perform pg_temp.sign_in_as(joiner);
  perform public.join_partnership((select code from invite));
end;
$$;

-- Activity by `actor`, as the app's triggers record it; returns its id.
create function pg_temp.activity(actor text, kind text, item text default null) returns uuid
language sql as $$
  insert into public.activity (actor_id, kind, ref_id, text)
  values (pg_temp.uid(actor), kind, gen_random_uuid(), item)
  returning id;
$$;

create function pg_temp.pushes(activity uuid) returns table (token text, title text, body text)
language sql as $$
  select token, title, body from private.activity_pushes(activity) order by token;
$$;

-- Quiet hours that leave the partner awake right now, so only the rule being tested decides.
update public.notification_settings set quiet_start = (now() + interval '2 hours')::time,
  quiet_end = (now() + interval '3 hours')::time;

select pg_temp.pair('alex', 'sam');
reset role;
insert into public.push_tokens (user_id, token, platform) values
  (pg_temp.uid('sam'), 'ExponentPushToken[sam-phone]', 'ios'),
  (pg_temp.uid('sam'), 'ExponentPushToken[sam-tablet]', 'android'),
  (pg_temp.uid('alex'), 'ExponentPushToken[alex-phone]', 'ios');

select results_eq(
  $$ select * from pg_temp.pushes(pg_temp.activity('alex', 'nudge')) $$,
  $$ values
    ('ExponentPushToken[sam-phone]'::text, 'Alex nudged you'::text, 'A small step now? Just 5 minutes counts.'::text),
    ('ExponentPushToken[sam-tablet]', 'Alex nudged you', 'A small step now? Just 5 minutes counts.') $$,
  'a nudge goes to each of the partner''s phones, and not the sender''s'
);

select results_eq(
  $$ select title, body from pg_temp.pushes(pg_temp.activity('alex', 'cheer')) limit 1 $$,
  $$ values ('Alex sent you a cheer'::text, 'Keep climbing.'::text) $$,
  'a cheer says who sent it'
);

select results_eq(
  $$ select title from pg_temp.pushes(pg_temp.activity('alex', 'step_done', 'Pick dates')) limit 1 $$,
  $$ values ('Alex reached camp “Pick dates”'::text) $$,
  'a camp reached is pushed, with its name'
);

select results_eq(
  $$ select title from pg_temp.pushes(pg_temp.activity('alex', 'goal_done', 'Run a 10k')) limit 1 $$,
  $$ values ('Alex reached the summit of “Run a 10k”'::text) $$,
  'a summit is pushed'
);

select results_eq(
  $$ select title, body from pg_temp.pushes(pg_temp.activity('alex', 'task_done', 'Buy paint')) limit 1 $$,
  $$ values ('Alex ticked off “Buy paint”'::text, 'Send a cheer from Together.'::text) $$,
  'a shared to-do ticked off is pushed'
);

select is_empty(
  $$ select * from pg_temp.pushes(pg_temp.activity('alex', 'habit_done', 'Read')) $$,
  'a habit tick is not pushed; it waits in the feed'
);

select is_empty(
  $$ select * from pg_temp.pushes(pg_temp.activity('alex', 'all_habits_done')) $$,
  'every habit done for the day is not pushed either'
);

select results_eq(
  $$ select title from pg_temp.pushes(pg_temp.activity('sam', 'nudge')) $$,
  $$ values ('Sam nudged you'::text) $$,
  'pushes go the other way too'
);

-- Quiet hours, in the partner's own time zone.
update public.profiles set time_zone = 'Asia/Tokyo' where id = pg_temp.uid('sam');
update public.notification_settings
  set quiet_start = ((now() at time zone 'Asia/Tokyo') - interval '1 hour')::time,
      quiet_end = ((now() at time zone 'Asia/Tokyo') + interval '1 hour')::time
  where user_id = pg_temp.uid('sam');
select is_empty(
  $$ select * from pg_temp.pushes(pg_temp.activity('alex', 'nudge')) $$,
  'nothing is pushed during the partner''s quiet hours, in their time zone'
);

update public.notification_settings
  set quiet_start = ((now() at time zone 'Asia/Tokyo') - interval '1 hour')::time,
      quiet_end = ((now() at time zone 'Asia/Tokyo') - interval '30 minutes')::time
  where user_id = pg_temp.uid('sam');
select isnt_empty(
  $$ select * from pg_temp.pushes(pg_temp.activity('alex', 'nudge')) $$,
  'once quiet hours are over, pushes come again'
);

update public.notification_settings
  set quiet_start = ((now() at time zone 'Asia/Tokyo') + interval '1 hour')::time,
      quiet_end = ((now() at time zone 'Asia/Tokyo') - interval '1 hour')::time
  where user_id = pg_temp.uid('sam');
select isnt_empty(
  $$ select * from pg_temp.pushes(pg_temp.activity('alex', 'nudge')) $$,
  'quiet hours that run past midnight hold only their own hours'
);

-- Saving activity sends the pushes to Expo.
select ok(
  exists (
    select 1 from net.http_request_queue
    where url = 'https://exp.host/--/api/v2/push/send'
      and convert_from(body, 'utf8')::jsonb @> '[{"to": "ExponentPushToken[sam-phone]", "title": "Alex nudged you"}]'
  ),
  'saving a nudge sends it to the Expo Push API'
);

select ok(
  not exists (
    select 1 from net.http_request_queue
    where convert_from(body, 'utf8') like '%Alex did%' or convert_from(body, 'utf8') like '%Read%'
  ),
  'habit ticks send nothing'
);

select is(
  (select count(*)::int from net.http_request_queue
   where convert_from(body, 'utf8')::jsonb @> '[{"to": "ExponentPushToken[alex-phone]"}]'),
  1,
  'a user''s phones get only pushes meant for them (only Sam''s nudge reached Alex)'
);

-- No partner, no pushes.
select pg_temp.sign_in_as('sam');
select public.leave_partnership();
reset role;
select is_empty(
  $$ select * from pg_temp.pushes(pg_temp.activity('alex', 'nudge')) $$,
  'without a partner, nothing is pushed'
);

select ok(
  not has_function_privilege('authenticated', 'private.activity_pushes(uuid)', 'execute'),
  'signed-in users cannot read anyone''s pushes'
);

select is(
  (select extnamespace::regnamespace::text from pg_extension where extname = 'pg_net'),
  'extensions',
  'pg_net lives in the extensions schema, out of the API''s public schema'
);

select * from finish();
rollback;
