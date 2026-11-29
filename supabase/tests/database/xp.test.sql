-- XP is worked out from what's done: 10 for each habit tick, finished to-do and finished camp,
-- counted over all time. Undoing something takes its XP back. Only the user's own things count.
begin;
select plan(7);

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

select pg_temp.sign_in_as('alex');
select is(public.my_xp(), 0, 'a new user has no XP');

-- A habit ticked on two days, a to-do done and one open, a camp done and one still to climb.
insert into public.habits (title, shared) values ('Read', true);
insert into public.habit_logs (habit_id, day)
select id, day from public.habits, (values (current_date), (current_date - 1)) as days(day)
where owner_id = pg_temp.uid('alex');
insert into public.tasks (title, shared, done_at) values ('Call the bank', true, now());
insert into public.tasks (title, shared) values ('Buy paint', true);
create temp table trip (goal_id uuid);
grant select, insert on trip to public;
insert into trip select public.create_goal('Plan the trip', true, 'Pick dates');
select public.add_goal_step((select goal_id from trip), 'Book flights');
select public.complete_goal_step(
  (select id from public.goal_steps where goal_id = (select goal_id from trip) and position = 0)
);

select is(public.my_xp(), 40, 'each habit tick, finished to-do and finished camp is worth 10');

-- The partner's shared things are visible to Alex, but they're Sam's XP.
select pg_temp.sign_in_as('sam');
insert into public.tasks (title, shared, done_at) values ('Water plants', true, now());
select is(public.my_xp(), 10, 'the partner earns their own XP');
select pg_temp.sign_in_as('alex');
select is(public.my_xp(), 40, 'and none of it counts for the user');

delete from public.habit_logs where day = current_date - 1;
select is(public.my_xp(), 30, 'unticking takes the XP back');

select public.archive_habit((select id from public.habits where owner_id = pg_temp.uid('alex')));
select is(public.my_xp(), 30, 'ticks on a habit that was archived still count');

reset role;
select ok(
  not has_function_privilege('anon', 'public.my_xp()', 'execute'),
  'signed-out callers cannot ask for XP'
);

select * from finish();
rollback;
