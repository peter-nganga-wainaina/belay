-- Streaks and rest days, worked out in each owner's time zone.
begin;
select plan(21);

create temp table test_users (handle text primary key, id uuid not null default gen_random_uuid());
insert into test_users (handle) values ('alex'), ('sam'), ('kai'), ('pat');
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

create function pg_temp.sign_out() returns void language sql as $$
  select set_config('role', 'postgres', true), set_config('request.jwt.claims', null, true);
$$;

create function pg_temp.today(zone text) returns date language sql as $$
  select (now() at time zone zone)::date;
$$;

-- A habit for `handle` that has existed since `days_ago` days before today (in UTC).
create function pg_temp.habit(handle text, title text, days_ago int) returns uuid language sql as $$
  insert into public.habits (owner_id, title, created_at)
  values (pg_temp.uid(handle), title, now() - make_interval(days => days_ago))
  returning id;
$$;

-- Logs every day from `from_day` to `to_day` for the habit, except the days in `skip`.
create function pg_temp.log_days(habit uuid, from_day date, to_day date, skip date[] default '{}')
returns void language sql as $$
  insert into public.habit_logs (habit_id, day)
  select habit, day::date from generate_series(from_day, to_day, interval '1 day') day
  where not day::date = any (skip);
$$;

create function pg_temp.streak(handle text) returns jsonb language plpgsql as $$
declare result jsonb;
begin
  perform pg_temp.sign_in_as(handle);
  result := public.refresh_my_streak();
  perform pg_temp.sign_out();
  return result;
end;
$$;

create function pg_temp.state_on(result jsonb, target date) returns text language sql as $$
  select item ->> 'state' from jsonb_array_elements(result -> 'days') item
  where (item ->> 'day')::date = target;
$$;

-- Alex: no habits yet.
select is((pg_temp.streak('alex') ->> 'streak')::int, 0, 'with no habits there is no streak');
select is(jsonb_array_length(pg_temp.streak('alex') -> 'days'), 7, 'the strip shows the last 7 days');
select is(
  ((pg_temp.streak('alex') -> 'days') -> 6 ->> 'day')::date,
  pg_temp.today('UTC'),
  'the strip ends today'
);

-- Alex: one habit done for the last three days, not yet today.
create temp table ids (name text primary key, id uuid);
grant select on ids to public;
insert into ids values ('read', pg_temp.habit('alex', 'Read', 3));
select pg_temp.log_days((select id from ids where name = 'read'), pg_temp.today('UTC') - 3, pg_temp.today('UTC') - 1);

select is((pg_temp.streak('alex') ->> 'streak')::int, 3, 'each day with every habit done counts');
select is(pg_temp.state_on(pg_temp.streak('alex'), pg_temp.today('UTC')), 'open', 'today is still open, not missed');

select pg_temp.log_days((select id from ids where name = 'read'), pg_temp.today('UTC'), pg_temp.today('UTC'));
select is((pg_temp.streak('alex') ->> 'streak')::int, 4, 'today counts once it is done');

-- A second habit added yesterday and only done today: yesterday is now missed, so the
-- streak is today plus the two days before yesterday.
insert into ids values ('walk', pg_temp.habit('alex', 'Walk', 1));
select pg_temp.log_days((select id from ids where name = 'walk'), pg_temp.today('UTC'), pg_temp.today('UTC'));
select is(
  pg_temp.state_on(pg_temp.streak('alex'), pg_temp.today('UTC') - 1),
  'rest',
  'a missed day uses a rest day instead of breaking the streak'
);
select is((pg_temp.streak('alex') ->> 'streak')::int, 3, 'a rest day keeps the streak going without adding to it');
select is(
  (select count(*)::int from public.rest_days where user_id = pg_temp.uid('alex')),
  1,
  'refreshing again does not spend another rest day'
);

select pg_temp.log_days((select id from ids where name = 'walk'), pg_temp.today('UTC') - 1, pg_temp.today('UTC') - 1);
select is((pg_temp.streak('alex') ->> 'streak')::int, 4, 'logging the missed day later makes it count');
select is(
  (select count(*)::int from public.rest_days where user_id = pg_temp.uid('alex')),
  0,
  'and gives the rest day back'
);

-- Sam: two missed days in the same week (last Tuesday and Wednesday), every other day
-- done for the last two weeks.
create temp table last_week as
  select date_trunc('week', pg_temp.today('UTC') - 7)::date + 1 as tuesday,
         date_trunc('week', pg_temp.today('UTC') - 7)::date + 2 as wednesday;
grant select on last_week to public;
insert into ids values ('sam-read', pg_temp.habit('sam', 'Read', 15));
select pg_temp.log_days(
  (select id from ids where name = 'sam-read'), pg_temp.today('UTC') - 15, pg_temp.today('UTC'),
  array[(select tuesday from last_week), (select wednesday from last_week)]
);

select is(
  (pg_temp.streak('sam') ->> 'streak')::int,
  pg_temp.today('UTC') - (select wednesday from last_week),
  'with one rest day a week, the second missed day in a week ends the streak'
);
select is(
  (select array_agg(day) from public.rest_days where user_id = pg_temp.uid('sam')),
  array[(select wednesday from last_week)],
  'the rest day goes to the more recent missed day'
);

update public.profiles set rest_days_per_week = 2 where id = pg_temp.uid('sam');
select is(
  (pg_temp.streak('sam') ->> 'streak')::int,
  14,
  'with two rest days a week, both missed days are covered'
);

update public.profiles set rest_days_per_week = 0 where id = pg_temp.uid('sam');
delete from public.rest_days where user_id = pg_temp.uid('sam');
select is(
  (pg_temp.streak('sam') ->> 'streak')::int,
  pg_temp.today('UTC') - (select wednesday from last_week),
  'with no rest days, a missed day ends the streak'
);
select is(
  (pg_temp.streak('sam') ->> 'restDaysLeft')::int,
  0,
  'and none are left'
);

-- Kai (UTC+14) and Pat (UTC-11) are always on different dates. Each one's habit is done on
-- their own today.
update public.profiles set time_zone = 'Pacific/Kiritimati' where id = pg_temp.uid('kai');
update public.profiles set time_zone = 'Pacific/Pago_Pago' where id = pg_temp.uid('pat');
insert into ids values ('kai-swim', pg_temp.habit('kai', 'Swim', 2));
insert into ids values ('pat-swim', pg_temp.habit('pat', 'Swim', 2));
select pg_temp.log_days((select id from ids where name = 'kai-swim'), pg_temp.today('Pacific/Kiritimati'), pg_temp.today('Pacific/Kiritimati'));
select pg_temp.log_days((select id from ids where name = 'pat-swim'), pg_temp.today('Pacific/Pago_Pago'), pg_temp.today('Pacific/Pago_Pago'));

select is(
  (pg_temp.streak('kai') -> 'days') -> 6,
  jsonb_build_object('day', pg_temp.today('Pacific/Kiritimati'), 'state', 'done'),
  'a user far ahead of UTC is judged on their own today'
);
select is(
  (pg_temp.streak('pat') -> 'days') -> 6,
  jsonb_build_object('day', pg_temp.today('Pacific/Pago_Pago'), 'state', 'done'),
  'a user far behind UTC is judged on their own today'
);

-- Kai also has a weekly habit, never done. Weekly habits have their own progress and never
-- touch the day streak.
create temp table kai_before as select pg_temp.streak('kai') as result;
grant select on kai_before to public;
insert into public.habits (owner_id, title, times_per_week, created_at)
values (pg_temp.uid('kai'), 'Gym', 4, now() - interval '2 days');
select is(
  pg_temp.state_on(pg_temp.streak('kai'), pg_temp.today('Pacific/Kiritimati')),
  'done',
  'a weekly habit not done today leaves the day done'
);
select is(
  pg_temp.streak('kai') -> 'days',
  (select result -> 'days' from kai_before),
  'a weekly habit never done changes no day on the strip'
);

-- Pat cannot see anyone else's rest days.
select pg_temp.sign_in_as('pat');
select is_empty(
  format('select 1 from public.rest_days where user_id <> %L', pg_temp.uid('pat')),
  'another user''s rest days are never visible'
);

select * from finish();
rollback;
