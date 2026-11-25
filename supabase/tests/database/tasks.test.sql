-- Row Level Security for tasks: an owner has full access to their own tasks, and nobody
-- else (another signed-in user, or an anonymous caller) can see or change them.
-- Partner read access to shared tasks arrives with partnerships in Milestone 3.
begin;
select plan(9);

-- Two users. The ids are fixed so the claims below can name them.
insert into auth.users (id, email)
values
  ('00000000-0000-0000-0000-00000000000a', 'alex@example.com'),
  ('00000000-0000-0000-0000-00000000000b', 'sam@example.com');

-- Act as a signed-in user, the way PostgREST does for a request with that user's JWT.
create function pg_temp.sign_in_as(user_id uuid) returns void language sql as $$
  select set_config('role', 'authenticated', true),
         set_config('request.jwt.claims', json_build_object('sub', user_id, 'role', 'authenticated')::text, true);
$$;

select pg_temp.sign_in_as('00000000-0000-0000-0000-00000000000a');

select lives_ok(
  $$ insert into public.tasks (title) values ('Compare three quotes') $$,
  'a user can add a task'
);

select is(
  (select owner_id from public.tasks where title = 'Compare three quotes'),
  '00000000-0000-0000-0000-00000000000a'::uuid,
  'a new task belongs to the user who added it'
);

select throws_ok(
  $$ insert into public.tasks (title, owner_id)
     values ('Sneaky', '00000000-0000-0000-0000-00000000000b') $$,
  '42501',
  null,
  'a user cannot add a task for someone else'
);

select lives_ok(
  $$ update public.tasks set done_at = now() where title = 'Compare three quotes' $$,
  'a user can complete their own task'
);

-- Sam signs in and tries to reach Alex's task.
select pg_temp.sign_in_as('00000000-0000-0000-0000-00000000000b');

select is_empty(
  $$ select 1 from public.tasks $$,
  'another user cannot see the task'
);

update public.tasks set title = 'Hijacked';
delete from public.tasks;

-- Back as Alex to check Sam's attempts changed nothing.
select pg_temp.sign_in_as('00000000-0000-0000-0000-00000000000a');

select is(
  (select title from public.tasks),
  'Compare three quotes',
  'another user cannot rename the task'
);

select is(
  (select count(*) from public.tasks),
  1::bigint,
  'another user cannot delete the task'
);

select lives_ok(
  $$ delete from public.tasks where title = 'Compare three quotes' $$,
  'a user can delete their own task'
);

-- Signed out.
select set_config('role', 'anon', true), set_config('request.jwt.claims', null, true);

select throws_ok(
  $$ insert into public.tasks (title) values ('From nowhere') $$,
  '42501',
  null,
  'an anonymous caller cannot add tasks'
);

select * from finish();
rollback;
