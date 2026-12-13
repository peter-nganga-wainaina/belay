-- The Together summary: each user's name, streak and today's daily habits, for the user and,
-- once paired, their partner. Private habits count in the numbers (agreed), never by name.
begin;
select plan(9);

create temp table test_users (handle text primary key, id uuid not null default gen_random_uuid());
insert into test_users (handle) values ('alex'), ('sam'), ('casey');
grant select on test_users to public;

-- Profiles in UTC, so "today" is current_date.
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

-- Sam has two daily habits (one private) and one weekly one, all made two days ago. Both daily
-- ones were done yesterday; today only the private one is.
insert into public.habits (owner_id, title, shared, times_per_week, created_at)
values (pg_temp.uid('sam'), 'Read', true, null, now() - interval '2 days'),
       (pg_temp.uid('sam'), 'Journal', false, null, now() - interval '2 days'),
       (pg_temp.uid('sam'), 'Swim', true, 3, now() - interval '2 days');
insert into public.habit_logs (habit_id, day)
select id, current_date - 1 from public.habits where owner_id = pg_temp.uid('sam') and times_per_week is null;
insert into public.habit_logs (habit_id, day)
select id, current_date from public.habits where owner_id = pg_temp.uid('sam') and title = 'Journal';

select pg_temp.sign_in_as('alex');
select is(
  public.together_summary(),
  jsonb_build_object(
    'me', jsonb_build_object('name', 'Alex', 'streak', 0, 'xp', 0, 'habitsDone', 0, 'habitsTotal', 0),
    'partner', null
  ),
  'without a partner, the summary has only the user'
);

create temp table invite as select public.create_invite() as code;
grant select on invite to public;
select pg_temp.sign_in_as('sam');
select public.join_partnership((select code from invite));

select is(
  public.together_summary() -> 'me',
  jsonb_build_object('name', 'Sam', 'streak', 1, 'xp', 30, 'habitsDone', 1, 'habitsTotal', 2),
  'the user''s card: streak, XP, and today''s daily habits with private ones counted'
);

select pg_temp.sign_in_as('alex');
select is(
  public.together_summary() -> 'partner',
  jsonb_build_object('name', 'Sam', 'streak', 1, 'xp', 30, 'habitsDone', 1, 'habitsTotal', 2),
  'the partner''s card shows the same numbers the partner sees'
);
select is(
  public.together_summary() -> 'me' ->> 'name',
  'Alex',
  'the user''s own card is still theirs'
);

-- Sam finishes today: the streak counts today as well.
reset role;
insert into public.habit_logs (habit_id, day)
select id, current_date from public.habits where owner_id = pg_temp.uid('sam') and title = 'Read';
select pg_temp.sign_in_as('alex');
select is(
  (public.together_summary() -> 'partner' ->> 'streak')::int,
  2,
  'the partner''s streak is up to date when it is asked for'
);
select is(
  (public.together_summary() -> 'partner' ->> 'habitsDone')::int,
  2,
  'and so are today''s habits'
);

-- Weekly habits aren't part of the day.
select is(
  (public.together_summary() -> 'partner' ->> 'habitsTotal')::int,
  2,
  'weekly habits are not counted in today''s habits'
);

select pg_temp.sign_in_as('casey');
select is(
  public.together_summary() -> 'partner',
  'null'::jsonb,
  'someone else gets no partner card'
);

select pg_temp.sign_in_as('sam');
select public.leave_partnership();
select is(public.together_summary() -> 'partner', 'null'::jsonb, 'after leaving, no partner card');

select * from finish();
rollback;
