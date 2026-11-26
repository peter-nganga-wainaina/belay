-- Row Level Security for tasks: an owner has full access to their own tasks, and nobody
-- else (another signed-in user, or an anonymous caller) can see or change them.
-- Partner read access to shared tasks arrives with partnerships in Milestone 3.
begin;
select plan(12);

-- Fresh users with random ids, so the tests pass whatever data the database already holds.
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
  $$ insert into public.tasks (title) values ('Compare three quotes') $$,
  'a user can add a task'
);

select is(
  (select owner_id from public.tasks where title = 'Compare three quotes'),
  pg_temp.uid('alex'),
  'a new task belongs to the user who added it'
);

select throws_ok(
  $$ insert into public.tasks (title, owner_id) values ('Sneaky', pg_temp.uid('sam')) $$,
  '42501',
  null,
  'a user cannot add a task for someone else'
);

select lives_ok(
  $$ update public.tasks set done_at = now() where title = 'Compare three quotes' $$,
  'a user can complete their own task'
);

-- Sam signs in and tries to reach Alex's task.
select pg_temp.sign_in_as('sam');

select is_empty(
  $$ select 1 from public.tasks $$,
  'another user cannot see the task'
);

update public.tasks set title = 'Hijacked';
delete from public.tasks;

-- Back as Alex to check Sam's attempts changed nothing.
select pg_temp.sign_in_as('alex');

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
  $$ update public.tasks set title = 'Compare four quotes', due_date = '2026-12-10', shared = true
     where title = 'Compare three quotes' $$,
  'a user can change their task''s title, due date and sharing'
);

select throws_ok(
  $$ update public.tasks set created_at = now() - interval '1 year' $$,
  '42501',
  null,
  'a user cannot change when their task was created'
);

select throws_ok(
  $$ update public.tasks set owner_id = pg_temp.uid('sam') $$,
  '42501',
  null,
  'a user cannot give their task to someone else'
);

select lives_ok(
  $$ delete from public.tasks where title = 'Compare four quotes' $$,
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
