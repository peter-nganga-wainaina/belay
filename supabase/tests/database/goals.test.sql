-- Goals and their steps: the step rules are kept by the database functions, and nobody but
-- the owner can see or change a goal.
begin;
select plan(42);

create temp table test_users (handle text primary key, id uuid not null default gen_random_uuid());
insert into test_users (handle) values ('alex'), ('sam');
grant select on test_users to public;

insert into auth.users (id, email)
select id, handle || '-' || id || '@test.belay' from test_users;

-- Ids saved while signed in as the owner, so another user's attempts can name them.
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

create function pg_temp.step(step_title text) returns uuid language sql as $$
  select id from public.goal_steps where title = step_title;
$$;

-- The goal's camps bottom to top, with a tick on the done ones: 'Plan✓ Draft Send'.
create function pg_temp.camps(target uuid) returns text language sql as $$
  select string_agg(title || case when done_at is not null then '✓' else '' end, ' ' order by position)
  from public.goal_steps where goal_id = target;
$$;

create function pg_temp.positions(target uuid) returns int[] language sql as $$
  select array_agg(position order by position) from public.goal_steps where goal_id = target;
$$;

create function pg_temp.completed(target uuid) returns boolean language sql as $$
  select completed_at is not null from public.goals where id = target;
$$;

select pg_temp.sign_in_as('alex');

insert into saved select 'trip', public.create_goal('Plan a trip', true, 'Pick dates');

select is(
  (select owner_id from public.goals where id = pg_temp.saved('trip')),
  pg_temp.uid('alex'),
  'a new goal belongs to the user who created it'
);

select is(pg_temp.camps(pg_temp.saved('trip')), 'Pick dates', 'a new goal starts with its first camp');

select isnt(
  (select seed from public.goals where id = pg_temp.saved('trip')),
  null,
  'a new goal gets a seed for its mountain'
);

select throws_ok(
  $$ select public.create_goal('  ', false, 'Step') $$,
  '23514', null, 'a goal needs a title'
);

select throws_ok(
  $$ insert into public.goals (title) values ('Sneaky') $$,
  '42501', null, 'goals cannot be inserted directly'
);

select throws_ok(
  format($$ insert into public.goal_steps (goal_id, title, position) values (%L, 'Sneaky', 9) $$,
         pg_temp.saved('trip')),
  '42501', null, 'steps cannot be inserted directly'
);

select throws_ok(
  $$ update public.goal_steps set done_at = now() $$,
  '42501', null, 'steps cannot be changed directly'
);

select throws_ok(
  $$ update public.goals set seed = 1 $$,
  '42501', null, 'the seed cannot be changed'
);

select lives_ok(
  $$ update public.goals set title = 'Plan a summer trip', shared = false $$,
  'the owner can rename a goal and change its sharing'
);

select public.add_goal_step(pg_temp.saved('trip'), 'Book flights');
select is(pg_temp.camps(pg_temp.saved('trip')), 'Pick dates Book flights', 'a step with no place goes last');

select public.add_goal_step(pg_temp.saved('trip'), 'Ask for time off', 0);
select is(
  pg_temp.camps(pg_temp.saved('trip')),
  'Ask for time off Pick dates Book flights',
  'a step placed at the current camp becomes the next camp'
);

select throws_ok(
  $$ select public.complete_goal_step(pg_temp.step('Pick dates')) $$,
  'P0001', null, 'only the current camp can be completed'
);

select public.complete_goal_step(pg_temp.step('Ask for time off'));
select is(
  pg_temp.camps(pg_temp.saved('trip')),
  'Ask for time off✓ Pick dates Book flights',
  'completing the current camp marks it done'
);

select lives_ok(
  $$ select public.complete_goal_step(pg_temp.step('Ask for time off')) $$,
  'completing a done camp again changes nothing'
);

select public.add_goal_step(pg_temp.saved('trip'), 'Save money', 0);
select is(
  pg_temp.camps(pg_temp.saved('trip')),
  'Ask for time off✓ Save money Pick dates Book flights',
  'a step can never go below a done camp'
);

select throws_ok(
  $$ select public.move_goal_step(pg_temp.step('Ask for time off'), 1) $$,
  'P0001', null, 'a done camp cannot move'
);

select throws_ok(
  $$ select public.move_goal_step(pg_temp.step('Save money'), -1) $$,
  'P0001', null, 'a camp cannot move below the current camp'
);

select throws_ok(
  $$ select public.move_goal_step(pg_temp.step('Book flights'), 1) $$,
  'P0001', null, 'the last camp cannot move higher'
);

select throws_ok(
  $$ select public.move_goal_step(pg_temp.step('Save money'), 2) $$,
  '22023', null, 'a camp moves one place at a time'
);

select public.move_goal_step(pg_temp.step('Save money'), 1);
select is(
  pg_temp.camps(pg_temp.saved('trip')),
  'Ask for time off✓ Pick dates Save money Book flights',
  'a camp can swap with the one above it'
);

select throws_ok(
  $$ select public.remove_goal_step(pg_temp.step('Ask for time off')) $$,
  'P0001', null, 'a done camp cannot be removed'
);

select public.remove_goal_step(pg_temp.step('Save money'));
select is(
  pg_temp.camps(pg_temp.saved('trip')) || ' ' || pg_temp.positions(pg_temp.saved('trip'))::text,
  'Ask for time off✓ Pick dates Book flights {0,1,2}',
  'removing a camp closes the gap'
);

select public.complete_goal_step(pg_temp.step('Pick dates'));
select public.complete_goal_step(pg_temp.step('Book flights'));
select ok(pg_temp.completed(pg_temp.saved('trip')), 'the goal is finished when every camp is done');

select public.add_goal_step(pg_temp.saved('trip'), 'Pack');
select ok(not pg_temp.completed(pg_temp.saved('trip')), 'adding a camp to a finished goal reopens it');

select public.remove_goal_step(pg_temp.step('Pack'));
select ok(pg_temp.completed(pg_temp.saved('trip')), 'removing the only camp left to do finishes the goal');

insert into saved select 'run', public.create_goal('Run a 10k', false, 'Buy shoes');
insert into saved select 'shoes', pg_temp.step('Buy shoes');

select throws_ok(
  $$ select public.remove_goal_step(pg_temp.step('Buy shoes')) $$,
  'P0001', null, 'a goal keeps at least one camp'
);

-- Renaming a camp (2.8f): only its name can change; order and done state stay with the
-- step functions.
select lives_ok(
  $$ update public.goal_steps set title = 'Buy running shoes' where id = pg_temp.saved('shoes') $$,
  'the owner can rename a camp'
);

select is(
  (select title from public.goal_steps where id = pg_temp.saved('shoes')),
  'Buy running shoes',
  'the camp has its new name'
);

select throws_ok(
  $$ update public.goal_steps set title = ' ' where id = pg_temp.saved('shoes') $$,
  '23514', null, 'a camp cannot be renamed to a blank name'
);

select throws_ok(
  $$ update public.goal_steps set position = 5 where id = pg_temp.saved('shoes') $$,
  '42501', null, 'a camp cannot be moved by changing its position directly'
);

select throws_ok(
  $$ update public.goal_steps set done_at = now() where id = pg_temp.saved('shoes') $$,
  '42501', null, 'a camp cannot be marked done directly'
);

-- Sam signs in and tries to reach Alex's goals.
select pg_temp.sign_in_as('sam');

select is_empty($$ select 1 from public.goals $$, 'another user cannot see the goals');

select is_empty($$ select 1 from public.goal_steps $$, 'another user cannot see their steps');

select throws_ok(
  $$ select public.add_goal_step(pg_temp.saved('run'), 'Sneaky') $$,
  'P0002', null, 'another user cannot add a step'
);

select throws_ok(
  $$ select public.complete_goal_step(pg_temp.saved('shoes')) $$,
  'P0002', null, 'another user cannot complete a step'
);

select throws_ok(
  $$ select public.remove_goal_step(pg_temp.saved('shoes')) $$,
  'P0002', null, 'another user cannot remove a step'
);

update public.goals set title = 'Hijacked';
update public.goal_steps set title = 'Hijacked';
delete from public.goals;

reset role;
select set_config('request.jwt.claims', null, true);

select is(
  (select count(*)::int from public.goals where title = 'Hijacked'),
  0,
  'another user cannot rename the goal'
);

select is(
  (select count(*)::int from public.goal_steps where title = 'Hijacked'),
  0,
  'another user cannot rename a camp'
);

select is(
  (select count(*)::int from public.goals where owner_id = pg_temp.uid('alex')),
  2,
  'another user cannot delete the goals'
);

-- Deleting a goal (2.8c) takes its camps with it.
select pg_temp.sign_in_as('alex');

select lives_ok(
  $$ delete from public.goals where id = pg_temp.saved('run') $$,
  'the owner can delete a goal'
);

reset role;
select set_config('request.jwt.claims', null, true);

select is_empty(
  $$ select 1 from public.goals where id = pg_temp.saved('run') $$,
  'the deleted goal is gone'
);

select is_empty(
  $$ select 1 from public.goal_steps where goal_id = pg_temp.saved('run') $$,
  'its camps are gone too'
);

select * from finish();
rollback;
