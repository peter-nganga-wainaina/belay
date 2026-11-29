-- Push tokens: each phone a user signs in on registers its Expo push token, so pushes from the
-- partner reach it. Users see and remove only their own; a token belongs to one user at a time.
begin;
select plan(13);

create temp table test_users (handle text primary key, id uuid not null default gen_random_uuid());
insert into test_users (handle) values ('alex'), ('sam');
grant select on test_users to public;

insert into auth.users (id, email)
select id, handle || '-' || id || '@test.belay' from test_users;

create function pg_temp.uid(handle text) returns uuid language sql as $$
  select id from test_users where test_users.handle = uid.handle;
$$;

create function pg_temp.sign_in_as(handle text) returns void language sql as $$
  select set_config('role', 'authenticated', true),
         set_config('request.jwt.claims', json_build_object('sub', pg_temp.uid(handle), 'role', 'authenticated')::text, true);
$$;

select pg_temp.sign_in_as('alex');

select lives_ok(
  $$ select public.register_push_token('ExponentPushToken[alex-phone]', 'ios') $$,
  'a user can register their phone'
);
select results_eq(
  $$ select user_id, token, platform from public.push_tokens $$,
  format($$ values (%L::uuid, 'ExponentPushToken[alex-phone]'::text, 'ios'::text) $$, pg_temp.uid('alex')),
  'the token is saved as theirs'
);
select lives_ok(
  $$ select public.register_push_token('ExponentPushToken[alex-phone]', 'ios') $$,
  'registering the same phone again is fine'
);
select is((select count(*)::int from public.push_tokens), 1, 'and keeps one row');

select throws_ok(
  $$ select public.register_push_token('not-a-token', 'ios') $$,
  '22023', null, 'something that isn''t an Expo push token is refused'
);
select throws_ok(
  $$ select public.register_push_token('ExponentPushToken[x]', 'windows') $$,
  '22023', null, 'only iOS and Android phones register'
);
select throws_ok(
  format($$ insert into public.push_tokens (user_id, token, platform) values (%L, 'ExponentPushToken[planted]', 'ios') $$,
    pg_temp.uid('sam')),
  '42501', null, 'tokens can''t be written directly, even for someone else'
);

-- The same phone, now signed in as someone else, belongs to them alone.
select pg_temp.sign_in_as('sam');
select is((select count(*)::int from public.push_tokens), 0, 'a user can''t see someone else''s tokens');
select public.register_push_token('ExponentPushToken[alex-phone]', 'ios');
reset role;
select results_eq(
  $$ select user_id from public.push_tokens where token = 'ExponentPushToken[alex-phone]' $$,
  format($$ values (%L::uuid) $$, pg_temp.uid('sam')),
  'a phone signed in by another user stops getting the first user''s pushes'
);

select pg_temp.sign_in_as('alex');
select public.register_push_token('ExponentPushToken[alex-new]', 'android');
select pg_temp.sign_in_as('sam');
delete from public.push_tokens where token = 'ExponentPushToken[alex-new]';
reset role;
select is(
  (select count(*)::int from public.push_tokens where token = 'ExponentPushToken[alex-new]'),
  1, 'a user can''t remove someone else''s token'
);

select pg_temp.sign_in_as('alex');
delete from public.push_tokens where token = 'ExponentPushToken[alex-new]';
reset role;
select is(
  (select count(*)::int from public.push_tokens where user_id = pg_temp.uid('alex')),
  0, 'a user can remove their own token, as signing out does'
);

select set_config('role', 'anon', true), set_config('request.jwt.claims', '', true);
select throws_ok(
  $$ select public.register_push_token('ExponentPushToken[anon]', 'ios') $$,
  '42501', null, 'signed out, nothing can be registered'
);

reset role;
delete from auth.users where id = pg_temp.uid('sam');
select is_empty(
  $$ select 1 from public.push_tokens where token = 'ExponentPushToken[alex-phone]' $$,
  'deleting a user deletes their tokens'
);

select * from finish();
rollback;
