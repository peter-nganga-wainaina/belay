-- Streak freezes: bought with XP (200 each, at most 2 held), used on a missed day once the
-- week's rest days are gone, only for days on or after the day they were bought, and given
-- back when the covered day is logged later. The XP balance is earned minus spent.
begin;
select plan(29);

create temp table test_users (handle text primary key, id uuid not null default gen_random_uuid());
insert into test_users (handle) values ('alex'), ('sam'), ('kai'), ('pat');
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

create function pg_temp.sign_out() returns void language sql as $$
  select set_config('role', 'postgres', true), set_config('request.jwt.claims', null, true);
$$;

create function pg_temp.today() returns date language sql as $$
  select (now() at time zone 'UTC')::date;
$$;

-- A daily habit for `handle`, added `days_ago` days ago, logged on every one of those days and
-- today except the days in `skip`. Each log is 10 XP.
create function pg_temp.habit(handle text, days_ago int, skip date[] default '{}') returns uuid
language plpgsql as $$
declare habit uuid;
begin
  insert into public.habits (owner_id, title, created_at)
  values (pg_temp.uid(handle), 'Read', now() - make_interval(days => days_ago))
  returning id into habit;
  insert into public.habit_logs (habit_id, day)
  select habit, day::date
  from generate_series(pg_temp.today() - days_ago, pg_temp.today(), interval '1 day') day
  where not day::date = any (skip);
  return habit;
end;
$$;

create function pg_temp.as_user(handle text, call text) returns jsonb language plpgsql as $$
declare result jsonb;
begin
  perform pg_temp.sign_in_as(handle);
  execute 'select public.' || call || '()' into result;
  perform pg_temp.sign_out();
  return result;
end;
$$;

create function pg_temp.day_on(result jsonb, target date) returns jsonb language sql as $$
  select item from jsonb_array_elements(result -> 'days') item where (item ->> 'day')::date = target;
$$;

-- A freeze held by `handle`, as if bought `days_ago` days ago. Free, to keep XP out of it.
create function pg_temp.give_freeze(handle text, days_ago int) returns void language sql as $$
  insert into public.streak_freezes (user_id, xp_cost, bought_at)
  values (pg_temp.uid(handle), 0, now() - make_interval(days => days_ago));
$$;

-- Buying.
select is(
  pg_temp.as_user('pat', 'my_xp_wallet'),
  '{"earned": 0, "spent": 0, "balance": 0, "freezesHeld": 0}'::jsonb,
  'a new user has no XP and no freezes'
);

select pg_temp.habit('pat', 18); -- 19 logs: 190 XP.
select is(pg_temp.as_user('pat', 'buy_streak_freeze') ->> 'status', 'short', 'under 200 XP buys nothing');
select is(
  (select count(*)::int from public.streak_freezes where user_id = pg_temp.uid('pat')),
  0,
  'and saves no freeze'
);

update public.profiles set rest_days_per_week = 0 where id = pg_temp.uid('pat');
create temp table ids (name text primary key, id uuid);
grant select on ids to public;
insert into ids values ('pat-run', pg_temp.habit('pat', 40)); -- 41 more logs: 600 XP in all.

create temp table bought as select pg_temp.as_user('pat', 'buy_streak_freeze') as result;
select is((select result ->> 'status' from bought), 'bought', 'with 200 XP or more, a freeze is bought');
select is(
  (select result -> 'wallet' from bought),
  '{"earned": 600, "spent": 200, "balance": 400, "freezesHeld": 1}'::jsonb,
  'it costs 200 XP and is held'
);

select is(pg_temp.as_user('pat', 'buy_streak_freeze') ->> 'status', 'bought', 'a second can be bought');
select is(
  pg_temp.as_user('pat', 'buy_streak_freeze'),
  '{"status": "full", "wallet": {"earned": 600, "spent": 400, "balance": 200, "freezesHeld": 2}}'::jsonb,
  'at most two are held, whatever the balance'
);
select pg_temp.sign_in_as('pat');
select is(public.my_xp(), 600, 'my_xp() still counts everything earned, spent or not');
select pg_temp.sign_out();

-- Undoing ticks after buying can't make the balance negative.
delete from public.habit_logs where habit_id = (select id from ids where name = 'pat-run');
select is(
  pg_temp.as_user('pat', 'my_xp_wallet'),
  '{"earned": 190, "spent": 400, "balance": 0, "freezesHeld": 2}'::jsonb,
  'the balance never goes below zero'
);

-- Who can see and change freezes.
select pg_temp.sign_in_as('pat');
select is((select count(*)::int from public.streak_freezes), 2, 'a user sees their own freezes');
select throws_ok(
  $$ insert into public.streak_freezes (user_id, xp_cost) values ((select auth.uid()), 0) $$,
  '42501', null, 'a user cannot add a freeze without paying'
);
select throws_ok(
  $$ update public.streak_freezes set used_on = current_date $$,
  '42501', null, 'a user cannot change a freeze'
);
select pg_temp.sign_in_as('kai');
select is_empty($$ select 1 from public.streak_freezes $$, 'nobody else sees them');
select pg_temp.sign_out();

-- Using them. Alex has no rest days, a freeze bought five days ago, and missed yesterday.
update public.profiles set rest_days_per_week = 0 where id = pg_temp.uid('alex');
insert into ids values ('alex-read', pg_temp.habit('alex', 10, array[pg_temp.today() - 1]));
select pg_temp.give_freeze('alex', 5);

create temp table alex_streak as select pg_temp.as_user('alex', 'refresh_my_streak') as result;
select is((select (result ->> 'streak')::int from alex_streak), 10, 'a freeze keeps the streak going over a missed day');
select is(
  (select pg_temp.day_on(result, pg_temp.today() - 1) from alex_streak),
  jsonb_build_object('day', pg_temp.today() - 1, 'state', 'rest', 'coveredBy', 'freeze'),
  'the day shows as covered, by a freeze'
);
select is(
  (select used_on from public.streak_freezes where user_id = pg_temp.uid('alex')),
  pg_temp.today() - 1,
  'the freeze is used on that day'
);
select is(
  (pg_temp.as_user('alex', 'my_xp_wallet') ->> 'freezesHeld')::int,
  0,
  'and is no longer held'
);
select is(
  (pg_temp.as_user('alex', 'refresh_my_streak') ->> 'streak')::int,
  10,
  'refreshing again uses nothing more'
);

-- Logging the missed day later gives the freeze back.
insert into public.habit_logs (habit_id, day) values ((select id from ids where name = 'alex-read'), pg_temp.today() - 1);
select is((pg_temp.as_user('alex', 'refresh_my_streak') ->> 'streak')::int, 11, 'the logged day now counts');
select is(
  (pg_temp.as_user('alex', 'my_xp_wallet') ->> 'freezesHeld')::int,
  1,
  'and the freeze is held again'
);

-- A freeze bought today can't save yesterday.
update public.profiles set rest_days_per_week = 0 where id = pg_temp.uid('kai');
select pg_temp.habit('kai', 10, array[pg_temp.today() - 1]);
select pg_temp.give_freeze('kai', 0);
select is(
  (pg_temp.as_user('kai', 'refresh_my_streak') ->> 'streak')::int,
  1,
  'a freeze only covers days from when it was bought'
);
select is(
  (pg_temp.as_user('kai', 'my_xp_wallet') ->> 'freezesHeld')::int,
  1,
  'so it stays held'
);

-- Sam has one rest day a week and missed last week's Tuesday and Wednesday. The rest day goes
-- to the newer day, as before, and a freeze to the older.
create temp table last_week as
  select date_trunc('week', pg_temp.today() - 7)::date + 1 as tuesday,
         date_trunc('week', pg_temp.today() - 7)::date + 2 as wednesday;
grant select on last_week to public;
select pg_temp.habit(
  'sam', 20, array[(select tuesday from last_week), (select wednesday from last_week)]
);
select pg_temp.give_freeze('sam', 15);
create temp table sam_streak as select pg_temp.as_user('sam', 'refresh_my_streak') as result;
select is((select (result ->> 'streak')::int from sam_streak), 19, 'a rest day and a freeze cover two missed days in a week');
select is(
  (select array_agg(day) from public.rest_days where user_id = pg_temp.uid('sam')),
  array[(select wednesday from last_week)],
  'the week''s rest day is used first'
);
select is(
  (select used_on from public.streak_freezes where user_id = pg_temp.uid('sam')),
  (select tuesday from last_week),
  'then the freeze'
);

-- With nothing left to cover a missed day, the streak ends there as before.
update public.profiles set rest_days_per_week = 0 where id = pg_temp.uid('sam');
delete from public.rest_days where user_id = pg_temp.uid('sam');
update public.streak_freezes set used_on = null where user_id = pg_temp.uid('sam');
select is(
  (pg_temp.as_user('sam', 'refresh_my_streak') ->> 'streak')::int,
  pg_temp.today() - (select wednesday from last_week),
  'with one freeze and no rest days, the older missed day ends the streak'
);

-- Together shows each person's XP balance, not their freezes.
create temp table invite (code text);
grant select, insert on invite to public;
select pg_temp.sign_in_as('alex');
insert into invite select public.create_invite();
select pg_temp.sign_in_as('pat');
select public.join_partnership((select code from invite));
create temp table summary as select public.together_summary() as result;
select pg_temp.sign_out();
select is((select (result -> 'partner' ->> 'xp')::int from summary), 110, 'the partner''s card shows their XP balance');
select is((select (result -> 'me' ->> 'xp')::int from summary), 0, 'and so does the user''s own');
select ok(
  not (select (result -> 'partner') ? 'freezesHeld' from summary),
  'freezes held are not shown to the partner'
);

select * from finish();
rollback;
