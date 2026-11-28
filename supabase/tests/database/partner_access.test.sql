-- What a partner can see of the other user's things: shared goals with their camps, shared habits
-- with their logs, shared to-dos, and only a count of private goals. They can change none of it,
-- someone who isn't the partner sees none of it, and leaving the partnership ends it all.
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

create function pg_temp.titles(query text) returns text[] language plpgsql as $$
declare result text[];
begin
  execute format('select coalesce(array_agg(title order by title), ''{}'') from (%s) rows', query) into result;
  return result;
end;
$$;

-- Alex's things: one of each kind shared, one of each kind private.
select pg_temp.sign_in_as('alex');
insert into saved select 'shared goal', public.create_goal('Run a 10k', true, 'Buy shoes');
insert into saved select 'private goal', public.create_goal('Write a will', false, 'Find a form');
select public.create_goal('Learn Welsh', false, 'Pick a course');
insert into public.habits (title, shared) values ('Read', true), ('Journal', false);
insert into saved select 'shared habit', id from public.habits where title = 'Read';
insert into saved select 'private habit', id from public.habits where title = 'Journal';
insert into public.habit_logs (habit_id, day)
values (pg_temp.saved('shared habit'), current_date - 1), (pg_temp.saved('private habit'), current_date - 1);
insert into public.tasks (title, shared) values ('Book dentist', true), ('Call bank', false);
insert into saved select 'shared task', id from public.tasks where title = 'Book dentist';
insert into saved select 'shared step', id from public.goal_steps where title = 'Buy shoes';

-- Before pairing, Sam sees nothing of Alex's.
select pg_temp.sign_in_as('sam');
select is(pg_temp.titles('select title from public.goals'), '{}', 'before pairing, no goals are visible');
select is(public.partner_private_goal_count(), 0, 'without a partner, the private goal count is zero');

select pg_temp.sign_in_as('alex');
select public.create_invite();
create temp table invite_code as select invite_code from public.partnerships;
grant select on invite_code to public;
select pg_temp.sign_in_as('sam');
select public.join_partnership((select invite_code from invite_code));

-- What the partner can read.
select is(pg_temp.titles('select title from public.goals'), '{"Run a 10k"}', 'a partner sees shared goals only');
select is(pg_temp.titles('select title from public.goal_steps'), '{"Buy shoes"}', 'a partner sees the camps of shared goals only');
select is(pg_temp.titles('select title from public.habits'), '{"Read"}', 'a partner sees shared habits only');
select is(
  (select array_agg(habit_id) from public.habit_logs),
  array[pg_temp.saved('shared habit')],
  'a partner sees the logs of shared habits only'
);
select is(pg_temp.titles('select title from public.tasks'), '{"Book dentist"}', 'a partner sees shared to-dos only');
select is(public.partner_private_goal_count(), 2, 'a partner sees how many private goals there are');

-- The partner can change none of it.
select throws_ok(
  format($$ insert into public.habit_logs (habit_id, day) values (%L, current_date) $$, pg_temp.saved('shared habit')),
  '42501', null, 'a partner cannot tick the other''s habit'
);

delete from public.habit_logs where habit_id = pg_temp.saved('shared habit');
update public.goal_steps set title = 'Renamed' where id = pg_temp.saved('shared step');
update public.goals set title = 'Renamed' where id = pg_temp.saved('shared goal');
delete from public.goals where id = pg_temp.saved('shared goal');
update public.habits set title = 'Renamed' where id = pg_temp.saved('shared habit');
update public.tasks set title = 'Renamed', done_at = now() where id = pg_temp.saved('shared task');
delete from public.tasks where id = pg_temp.saved('shared task');

select throws_ok(
  format($$ select public.complete_goal_step(%L) $$, pg_temp.saved('shared step')),
  'P0002', null, 'a partner cannot complete the other''s camp'
);
select throws_ok(
  format($$ select public.add_goal_step(%L, 'Sneaky', null) $$, pg_temp.saved('shared goal')),
  'P0002', null, 'a partner cannot add a camp to the other''s goal'
);
select throws_ok(
  format($$ select public.remove_goal_step(%L) $$, pg_temp.saved('shared step')),
  'P0002', null, 'a partner cannot remove the other''s camp'
);
select throws_ok(
  format($$ select public.archive_habit(%L) $$, pg_temp.saved('shared habit')),
  'P0002', null, 'a partner cannot delete the other''s habit'
);
select throws_ok(
  format($$ insert into public.goal_steps (goal_id, title, position) values (%L, 'Sneaky', 5) $$, pg_temp.saved('shared goal')),
  '42501', null, 'a partner cannot add camps directly'
);
select throws_ok(
  format($$ insert into public.tasks (owner_id, title) values (%L, 'Planted') $$, pg_temp.uid('alex')),
  '42501', null, 'a partner cannot add a to-do for the other'
);
select throws_ok(
  format($$ insert into public.habits (owner_id, title) values (%L, 'Planted') $$, pg_temp.uid('alex')),
  '42501', null, 'a partner cannot add a habit for the other'
);

-- Checked as the owner: none of the partner's attempts above changed anything.
select pg_temp.sign_in_as('alex');
select is(
  (select count(*)::int from public.habit_logs where habit_id = pg_temp.saved('shared habit')),
  1, 'the partner could not remove a log'
);
select is(pg_temp.titles('select title from public.goal_steps'), '{"Buy shoes","Find a form","Pick a course"}', 'the partner could not rename, add or remove camps');
select is((select done_at from public.goal_steps where id = pg_temp.saved('shared step')), null, 'the partner could not complete a camp');
select is(pg_temp.titles('select title from public.goals'), '{"Learn Welsh","Run a 10k","Write a will"}', 'the partner could not rename or delete goals');
select is(pg_temp.titles('select title from public.habits'), '{"Journal","Read"}', 'the partner could not rename habits');
select is((select archived_at from public.habits where id = pg_temp.saved('shared habit')), null, 'the partner could not archive a habit');
select is(
  (select array[title, coalesce(done_at::text, 'open')] from public.tasks where id = pg_temp.saved('shared task')),
  array['Book dentist', 'open'],
  'the partner could not change, tick or delete a to-do'
);

-- The owner still sees and can change everything of their own.
select is(pg_temp.titles('select title from public.tasks'), '{"Book dentist","Call bank"}', 'the owner still sees every to-do');
select is(public.partner_private_goal_count(), 0, 'the owner''s partner has no private goals to count');

-- Someone who isn't the partner sees nothing.
select pg_temp.sign_in_as('casey');
select is(pg_temp.titles('select title from public.goals'), '{}', 'someone else sees no goals');
select is(pg_temp.titles('select title from public.habits'), '{}', 'someone else sees no habits');
select is(pg_temp.titles('select title from public.tasks'), '{}', 'someone else sees no to-dos');

-- Leaving ends it.
select pg_temp.sign_in_as('sam');
select public.leave_partnership();
select is(pg_temp.titles('select title from public.goals'), '{}', 'after leaving, shared goals are hidden');
select is(pg_temp.titles('select title from public.habits'), '{}', 'after leaving, shared habits are hidden');

select * from finish();
rollback;
