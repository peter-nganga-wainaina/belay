-- Row Level Security for habits and their logs: an owner has full access to their own, and
-- nobody else can see or change them. Logs can't be for a day that hasn't started yet in
-- the owner's time zone.
begin;
select plan(27);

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

-- Editing and archiving (2.8c). Archived habits keep their history and stop counting
-- towards streaks from the day they were archived, so the archive time is the database's to set.
select lives_ok(
  $$ update public.habits set title = 'Read a chapter', minutes = 30, remind_at = '21:15', shared = true
     where title = 'Read' $$,
  'a user can change their habit''s title, length, reminder and sharing'
);

select throws_ok(
  $$ update public.habits set archived_at = now() - interval '30 days' $$,
  '42501',
  null,
  'a user cannot set when a habit was archived, so past days cannot be rewritten'
);

select throws_ok(
  $$ update public.habits set created_at = now() - interval '1 year' $$,
  '42501',
  null,
  'a user cannot change when their habit was created'
);

select throws_ok(
  $$ delete from public.habits $$,
  '42501',
  null,
  'a user cannot delete a habit outright, which would erase its history'
);

select pg_temp.sign_in_as('sam');

select throws_ok(
  format($$ select public.archive_habit(%L) $$,
    (select id from test_users where handle = 'alex')),
  'P0002',
  null,
  'archiving a habit that does not exist fails'
);

select set_config('role', 'postgres', true);
create temp table alex_habit as select id from public.habits where owner_id = pg_temp.uid('alex');
grant select on alex_habit to public;
select pg_temp.sign_in_as('sam');

select throws_ok(
  $$ select public.archive_habit((select id from alex_habit)) $$,
  'P0002',
  null,
  'another user cannot archive the habit'
);

select pg_temp.sign_in_as('alex');

-- Yesterday's log, so the habit has history to keep whatever the time of day. Before 10:00 UTC
-- the Kiritimati log above falls on today's UTC date, and "a user can unlog a day" removed it.
insert into public.habit_logs (habit_id, day)
select id, (now() at time zone 'UTC')::date - 1 from alex_habit;

select lives_ok(
  $$ select public.archive_habit((select id from alex_habit)) $$,
  'a user can archive their habit'
);

select ok(
  (select archived_at between now() - interval '1 minute' and now() from public.habits
   where id = (select id from alex_habit)),
  'archiving stamps the current time'
);

select ok(
  (select count(*) from public.habit_logs where habit_id = (select id from alex_habit)) > 0,
  'an archived habit keeps its logs'
);

-- Weekly habits: a number of times a week, from 1 to 6 (7 would be every day).
select lives_ok(
  $$ insert into public.habits (title, times_per_week) values ('Gym', 4) $$,
  'a user can add a habit for a number of times a week'
);

select is(
  (select times_per_week from public.habits where title = 'Read'),
  null,
  'a habit is every day unless a number of times a week is given'
);

select throws_ok(
  $$ insert into public.habits (title, times_per_week) values ('Never', 0) $$,
  '23514',
  null,
  'a weekly habit needs at least one time a week'
);

select throws_ok(
  $$ insert into public.habits (title, times_per_week) values ('Daily', 7) $$,
  '23514',
  null,
  'seven times a week is an every-day habit, not a weekly one'
);

-- Changing how often would rewrite which past days the habit counted towards the streak.
select throws_ok(
  $$ update public.habits set times_per_week = 3 where title = 'Gym' $$,
  '42501',
  null,
  'how often a habit repeats cannot be changed after it is added'
);

select * from finish();
rollback;
