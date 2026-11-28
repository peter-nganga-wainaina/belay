-- The activity feed: the database records when a user finishes something shared, and their
-- partner can see it and heart it. Nobody writes activity directly, private things never show
-- up, and an item made private later drops out of the partner's feed.
begin;
select plan(30);

create temp table test_users (handle text primary key, id uuid not null default gen_random_uuid());
insert into test_users (handle) values ('alex'), ('sam'), ('casey');
grant select on test_users to public;

insert into auth.users (id, email)
select id, handle || '-' || id || '@test.belay' from test_users;

create temp table saved (name text primary key, id uuid not null);
grant select, insert on saved to public;

create function pg_temp.uid(handle text) returns uuid language sql as $$
  select id from test_users where test_users.handle = uid.handle;
$$;

create function pg_temp.sign_in_as(handle text) returns void language sql as $$
  select set_config('role', 'authenticated', true),
         set_config('request.jwt.claims', json_build_object('sub', pg_temp.uid(handle), 'role', 'authenticated')::text, true);
$$;

create function pg_temp.saved(key text) returns uuid language sql as $$
  select id from saved where name = key;
$$;

-- What the signed-in user can see of the feed, oldest first: 'habit_done Read', 'all_habits_done'.
create function pg_temp.feed() returns text[] language sql as $$
  select coalesce(array_agg(trim(kind || ' ' || coalesce(text, '')) order by created_at, kind), '{}')
  from public.activity;
$$;

-- Alex and Sam are partners. Profiles are in UTC, so "today" is current_date.
select pg_temp.sign_in_as('alex');
create temp table invite as select public.create_invite() as code;
grant select on invite to public;
select pg_temp.sign_in_as('sam');
select public.join_partnership((select code from invite));

select pg_temp.sign_in_as('alex');
insert into public.habits (title, shared) values ('Read', true), ('Journal', false);
insert into saved select 'read', id from public.habits where title = 'Read';
insert into saved select 'journal', id from public.habits where title = 'Journal';

-- Habits.
insert into public.habit_logs (habit_id, day) values (pg_temp.saved('read'), current_date);
select is(pg_temp.feed(), '{"habit_done Read"}', 'ticking a shared habit records it, with its title');
select is(
  (select array[actor_id::text, day::text] from public.activity),
  array[pg_temp.uid('alex')::text, current_date::text],
  'the activity is the owner''s, for the day ticked'
);

delete from public.habit_logs where habit_id = pg_temp.saved('read');
select is(pg_temp.feed(), '{}', 'unticking takes it back out');

insert into public.habit_logs (habit_id, day) values (pg_temp.saved('journal'), current_date);
select is(pg_temp.feed(), '{}', 'ticking a private habit records nothing about it');

insert into public.habit_logs (habit_id, day) values (pg_temp.saved('read'), current_date);
select is(
  pg_temp.feed(),
  '{"all_habits_done","habit_done Read"}',
  'finishing every daily habit, private ones included, records the day as done'
);

delete from public.habit_logs where habit_id = pg_temp.saved('journal');
select is(pg_temp.feed(), '{"habit_done Read"}', 'unticking one again takes back the done day');

insert into public.habit_logs (habit_id, day) values (pg_temp.saved('journal'), current_date);
delete from public.habit_logs where habit_id = pg_temp.saved('read');
insert into public.habit_logs (habit_id, day) values (pg_temp.saved('read'), current_date);
select is(
  (select count(*)::int from public.activity where kind = 'all_habits_done'),
  1,
  'a done day is recorded once, however often habits are re-ticked'
);

-- Goals.
insert into saved select 'trip', public.create_goal('Plan a trip', true, 'Pick dates');
select public.add_goal_step(pg_temp.saved('trip'), 'Book flights', null);
insert into saved select 'will', public.create_goal('Write a will', false, 'Find a form');

select public.complete_goal_step((select id from public.goal_steps where title = 'Pick dates'));
select ok('step_done Pick dates' = any(pg_temp.feed()), 'reaching a camp on a shared goal records it');
select ok(not ('goal_done Plan a trip' = any(pg_temp.feed())), 'the goal is not done while camps remain');

select public.complete_goal_step((select id from public.goal_steps where title = 'Book flights'));
select ok('goal_done Plan a trip' = any(pg_temp.feed()), 'reaching the summit records the goal as done');

select public.complete_goal_step((select id from public.goal_steps where title = 'Find a form'));
select ok(
  not ('step_done Find a form' = any(pg_temp.feed())) and not ('goal_done Write a will' = any(pg_temp.feed())),
  'a private goal''s camps and summit record nothing'
);

-- To-dos.
insert into public.tasks (title, shared) values ('Book dentist', true), ('Call bank', false);
update public.tasks set done_at = now() where title in ('Book dentist', 'Call bank');
select ok('task_done Book dentist' = any(pg_temp.feed()), 'ticking a shared to-do records it');
select ok(not ('task_done Call bank' = any(pg_temp.feed())), 'ticking a private to-do records nothing');
update public.tasks set done_at = null where title = 'Book dentist';
select ok(not ('task_done Book dentist' = any(pg_temp.feed())), 'unticking a to-do takes it back out');

-- Nobody writes activity directly.
select throws_ok(
  $$ insert into public.activity (actor_id, kind, text) values (auth.uid(), 'goal_done', 'Fake') $$,
  '42501', null, 'activity cannot be written directly'
);
select throws_ok(
  $$ update public.activity set text = 'Changed' $$,
  '42501', null, 'activity cannot be changed'
);

-- The partner sees it; someone else doesn't.
select pg_temp.sign_in_as('sam');
select ok('habit_done Read' = any(pg_temp.feed()), 'the partner sees the activity');
select ok(not ('task_done Call bank' = any(pg_temp.feed())), 'the partner sees nothing private');

select pg_temp.sign_in_as('casey');
select is(pg_temp.feed(), '{}', 'someone who isn''t the partner sees no activity');

-- Hearts.
select pg_temp.sign_in_as('sam');
insert into saved select 'read done', id from public.activity where kind = 'habit_done';
select lives_ok(
  format($$ insert into public.reactions (activity_id) values (%L) $$, pg_temp.saved('read done')),
  'the partner can heart an activity'
);
select is(
  (select user_id from public.reactions where activity_id = pg_temp.saved('read done')),
  pg_temp.uid('sam'),
  'the heart is the partner''s'
);

select pg_temp.sign_in_as('alex');
select is(
  (select count(*)::int from public.reactions where activity_id = pg_temp.saved('read done')),
  1,
  'the owner sees the heart on their activity'
);
select throws_ok(
  format($$ insert into public.reactions (activity_id) values (%L) $$, pg_temp.saved('read done')),
  '42501', null, 'users cannot heart their own activity'
);
delete from public.reactions where activity_id = pg_temp.saved('read done');

select pg_temp.sign_in_as('casey');
select throws_ok(
  format($$ insert into public.reactions (activity_id) values (%L) $$, pg_temp.saved('read done')),
  '42501', null, 'someone who isn''t the partner cannot heart'
);

select pg_temp.sign_in_as('sam');
select is(
  (select count(*)::int from public.reactions),
  1,
  'nobody else can remove the partner''s heart'
);
delete from public.reactions where activity_id = pg_temp.saved('read done');
select is_empty($$ select * from public.reactions $$, 'the partner can take their heart back');

-- Made private later, it leaves the partner's feed.
select pg_temp.sign_in_as('alex');
update public.habits set shared = false where id = pg_temp.saved('read');
select ok('habit_done Read' = any(pg_temp.feed()), 'the owner still sees activity for an item made private');
select pg_temp.sign_in_as('sam');
select ok(not ('habit_done Read' = any(pg_temp.feed())), 'the partner no longer sees it');
select ok('all_habits_done' = any(pg_temp.feed()), 'done days stay visible to the partner');

-- Leaving the partnership ends it.
select public.leave_partnership();
select is(pg_temp.feed(), '{}', 'after leaving, the other''s activity is hidden');

select * from finish();
rollback;
