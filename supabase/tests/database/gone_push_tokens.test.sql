-- Tokens Expo reports as gone (the app was deleted, or the phone reset) are removed. Each push
-- request is remembered with its tokens in order; Expo's answer lists a ticket per token in the
-- same order. Answers are read just before the next push is sent.
begin;
select plan(8);

create temp table test_users (handle text primary key, id uuid not null default gen_random_uuid());
insert into test_users (handle) values ('alex'), ('sam');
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
select pg_temp.sign_in_as('alex');
insert into invite select public.create_invite();
select pg_temp.sign_in_as('sam');
select public.join_partnership((select code from invite));
reset role;

-- Awake, whatever the time.
update public.notification_settings set quiet_start = (now() + interval '2 hours')::time,
  quiet_end = (now() + interval '3 hours')::time;

insert into public.push_tokens (user_id, token, platform) values
  (pg_temp.uid('sam'), 'ExponentPushToken[a-kept]', 'ios'),
  (pg_temp.uid('sam'), 'ExponentPushToken[b-gone]', 'android');

-- A push that went out earlier, and Expo's answer to it: the second phone is gone.
insert into private.push_requests (request_id, tokens)
values (-1, array['ExponentPushToken[a-kept]', 'ExponentPushToken[b-gone]']);
insert into net._http_response (id, status_code, content_type, content) values (
  -1, 200, 'application/json',
  '{"data": [{"status": "ok", "id": "t1"},
             {"status": "error", "message": "gone", "details": {"error": "DeviceNotRegistered"}}]}'
);

select private.remove_gone_push_tokens();

select results_eq(
  $$ select token from public.push_tokens where user_id = pg_temp.uid('sam') $$,
  $$ values ('ExponentPushToken[a-kept]'::text) $$,
  'a token Expo reports as gone is removed, and the others kept'
);
select is_empty(
  $$ select 1 from private.push_requests where request_id = -1 $$,
  'an answered request is forgotten'
);

insert into private.push_requests (request_id, tokens) values (-2, array['ExponentPushToken[a-kept]']);
insert into private.push_requests (request_id, tokens, created_at)
values (-3, array['ExponentPushToken[a-kept]'], now() - interval '7 hours');
select private.remove_gone_push_tokens();
select results_eq(
  $$ select request_id from private.push_requests where request_id in (-2, -3) $$,
  $$ values (-2::bigint) $$,
  'a request still waiting for its answer is kept, unless its answer is long gone'
);

-- An answer that isn't Expo's JSON (a gateway error, say) is set aside without failing.
insert into private.push_requests (request_id, tokens) values (-4, array['ExponentPushToken[a-kept]']);
insert into net._http_response (id, status_code, content_type, content)
values (-4, 502, 'text/html', '<html>Bad gateway</html>');
select lives_ok($$ select private.remove_gone_push_tokens() $$, 'an answer that isn''t JSON is fine');
select is_empty($$ select 1 from private.push_requests where request_id = -4 $$, 'and is forgotten');

-- Sending a push remembers its tokens in the order they were sent.
insert into public.activity (actor_id, kind) values (pg_temp.uid('alex'), 'cheer');
select is(
  (select tokens from private.push_requests order by created_at desc, request_id desc limit 1),
  (select array_agg(message ->> 'to' order by position)
   from net.http_request_queue,
        jsonb_array_elements(convert_from(body, 'utf8')::jsonb) with ordinality as m(message, position)
   where id = (select max(id) from net.http_request_queue)),
  'a sent push is remembered with its tokens, in the order sent'
);

-- Sending a push first clears out tokens from earlier answers.
insert into public.push_tokens (user_id, token, platform)
values (pg_temp.uid('sam'), 'ExponentPushToken[c-gone]', 'ios');
insert into private.push_requests (request_id, tokens) values (-5, array['ExponentPushToken[c-gone]']);
insert into net._http_response (id, status_code, content_type, content) values (
  -5, 200, 'application/json; charset=utf-8',
  '{"data": [{"status": "error", "details": {"error": "DeviceNotRegistered"}}]}'
);
insert into public.activity (actor_id, kind) values (pg_temp.uid('alex'), 'nudge');
select is_empty(
  $$ select 1 from public.push_tokens where token = 'ExponentPushToken[c-gone]' $$,
  'the next push removes tokens reported gone since the last one'
);

select ok(
  not has_table_privilege('authenticated', 'private.push_requests', 'select'),
  'signed-in users cannot see push requests'
);

select * from finish();
rollback;
