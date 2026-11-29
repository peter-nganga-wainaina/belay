-- Notification settings: one row per user, made at sign-up with the defaults (reminders on,
-- evening check-in at 8pm, quiet hours 10pm to 7am). Only the user can read or change theirs;
-- the push sender reads them with the service role.
begin;
select plan(11);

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

select results_eq(
  format(
    'select reminders_on, check_in_at, quiet_start, quiet_end from public.notification_settings where user_id = %L',
    pg_temp.uid('alex')
  ),
  $$ values (true, '20:00'::time, '22:00'::time, '07:00'::time) $$,
  'a new user gets reminders on, an 8pm check-in and quiet hours from 10pm to 7am'
);

select pg_temp.sign_in_as('alex');

select is(
  (select array_agg(user_id) from public.notification_settings),
  array[pg_temp.uid('alex')],
  'a user sees only their own notification settings'
);

select lives_ok(
  $$ update public.notification_settings
     set reminders_on = false, check_in_at = '21:30', quiet_start = '23:00', quiet_end = '06:30' $$,
  'a user can change all their notification settings'
);

select results_eq(
  $$ select reminders_on, check_in_at, quiet_start, quiet_end from public.notification_settings $$,
  $$ values (false, '21:30'::time, '23:00'::time, '06:30'::time) $$,
  'the changes are saved'
);

select throws_ok(
  $$ update public.notification_settings set quiet_start = '07:00', quiet_end = '07:00' $$,
  '23514', null, 'quiet hours cannot start and end at the same time'
);

select throws_ok(
  format('update public.notification_settings set user_id = %L', pg_temp.uid('sam')),
  '42501', null, 'a user cannot move their settings to someone else'
);

select throws_ok(
  format('insert into public.notification_settings (user_id) values (%L)', pg_temp.uid('sam')),
  '42501', null, 'a user cannot add settings rows'
);

select throws_ok(
  $$ delete from public.notification_settings $$,
  '42501', null, 'a user cannot delete their settings'
);

select pg_temp.sign_in_as('sam');
update public.notification_settings set reminders_on = false where user_id = pg_temp.uid('alex');
reset role;
select is(
  (select check_in_at from public.notification_settings where user_id = pg_temp.uid('alex')),
  '21:30'::time,
  'a user cannot change someone else''s settings'
);

select set_config('role', 'anon', true), set_config('request.jwt.claims', null, true);
select is_empty(
  $$ select 1 from public.notification_settings $$,
  'a signed-out caller sees no notification settings'
);

reset role;
delete from auth.users where id = pg_temp.uid('alex');
select is_empty(
  format('select 1 from public.notification_settings where user_id = %L', pg_temp.uid('alex')),
  'deleting a user deletes their notification settings'
);

select * from finish();
rollback;
