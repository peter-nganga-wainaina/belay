-- Row Level Security for habits and their logs: an owner has full access to their own, and
-- nobody else can see or change them. Logs can't be for a day that hasn't started yet in
-- the owner's time zone.
begin;
select plan(13);

-- Fresh users with random ids, so the tests pass whatever data the database already holds.
-- Their profiles are created by the sign-up trigger, with time zone UTC.
create temp table test_users (handle text primary key, id uuid not null default gen_random_uuid());
insert into test_users (handle) values ('alex'), ('sam');
grant select on test_users to public;

insert into auth.users (id, email)
select id, handle || '-' || id || '@test.belay' from test_users;

create function pg_temp.uid(handle text) returns uuid language sql as $$
  select id from test_users where test_users.handle = uid.handle;
$$;

-- Act as a signed-in user, the way PostgREST does for a request with that user's JWT.
create function pg_temp.sign_in_as(handle text) returns void language sql as $$
  select set_config('role', 'authenticated', true),
         set_config('request.jwt.claims', json_build_object('sub', pg_temp.uid(handle), 'role', 'authenticated')::text, true);
$$;

select pg_temp.sign_in_as('alex');

select lives_ok(
  $$ insert into public.habits (title, minutes) values ('Read', 20) $$,
  'a user can add a habit'
);

select is(
  (select owner_id from public.habits where title = 'Read'),
  pg_temp.uid('alex'),
  'a new habit belongs to the user who added it'
);

select throws_ok(
  $$ insert into public.habits (title, owner_id) values ('Sneaky', pg_temp.uid('sam')) $$,
  '42501',
  null,
  'a user cannot add a habit for someone else'
);

select lives_ok(
  $$ insert into public.habit_logs (habit_id, day)
     select id, (now() at time zone 'UTC')::date from public.habits where title = 'Read' $$,
  'a user can log their habit for today'
);

select throws_ok(
  $$ insert into public.habit_logs (habit_id, day)
     select id, (now() at time zone 'UTC')::date from public.habits where title = 'Read' $$,
  '23505',
  null,
  'a day can only be logged once'
);

select throws_ok(
  $$ insert into public.habit_logs (habit_id, day)
     select id, (now() at time zone 'UTC')::date + 1 from public.habits where title = 'Read' $$,
  '42501',
  null,
  'a day that has not started yet cannot be logged'
);

-- Kiritimati (UTC+14) is always on a later date than Pago Pago (UTC-11).
update public.profiles set time_zone = 'Pacific/Kiritimati' where id = pg_temp.uid('alex');

select lives_ok(
  $$ insert into public.habit_logs (habit_id, day)
     select id, (now() at time zone 'Pacific/Kiritimati')::date from public.habits where title = 'Read'
     on conflict do nothing $$,
  'today is judged in the owner''s time zone, even when it is already tomorrow in UTC'
);

update public.profiles set time_zone = 'Pacific/Pago_Pago' where id = pg_temp.uid('alex');

select throws_ok(
  $$ insert into public.habit_logs (habit_id, day)
     select id, (now() at time zone 'Pacific/Kiritimati')::date from public.habits where title = 'Read' $$,
  '42501',
  null,
  'a day still in the future in the owner''s time zone cannot be logged'
);

update public.profiles set time_zone = 'UTC' where id = pg_temp.uid('alex');

-- Sam signs in and tries to reach Alex's habit and its logs.
select pg_temp.sign_in_as('sam');

select is_empty($$ select 1 from public.habits $$, 'another user cannot see the habit');

select is_empty($$ select 1 from public.habit_logs $$, 'another user cannot see its logs');

select throws_ok(
  format(
    $$ insert into public.habit_logs (habit_id, day) values (%L, (now() at time zone 'UTC')::date - 1) $$,
    (select id from public.habits where owner_id = pg_temp.uid('alex') limit 1)
  ),
  '42501',
  null,
  'another user cannot log the habit'
);

delete from public.habit_logs;

select pg_temp.sign_in_as('alex');

select ok(
  (select count(*) from public.habit_logs) > 0,
  'another user cannot delete the logs'
);

select lives_ok(
  $$ delete from public.habit_logs where day = (now() at time zone 'UTC')::date $$,
  'a user can unlog a day'
);

select * from finish();
rollback;
