-- Table access across the whole public schema. Signed-out callers may only read, and Row Level
-- Security leaves them nothing to see; neither they nor signed-in users get TRUNCATE (which
-- skips RLS), TRIGGER or REFERENCES. The schema-wide checks also cover tables added later.
begin;
select plan(13);

create temp table test_users (handle text primary key, id uuid not null default gen_random_uuid());
insert into test_users (handle) values ('alex');
grant select on test_users to public;

insert into auth.users (id, email)
select id, handle || '-' || id || '@test.belay' from test_users;

create function pg_temp.uid(handle text) returns uuid language sql as $$
  select id from test_users where test_users.handle = uid.handle;
$$;

-- One row in every table, so "sees nothing" means Row Level Security hid it.
create temp table seeded (name text primary key, id uuid not null default gen_random_uuid());
insert into seeded (name) values ('habit'), ('goal');
grant select on seeded to public;

insert into public.habits (id, owner_id, title)
values ((select id from seeded where name = 'habit'), pg_temp.uid('alex'), 'Read');
insert into public.habit_logs (habit_id, day)
values ((select id from seeded where name = 'habit'), current_date - 1);
insert into public.goals (id, owner_id, title)
values ((select id from seeded where name = 'goal'), pg_temp.uid('alex'), 'Run a 10k');
insert into public.goal_steps (goal_id, title, position)
values ((select id from seeded where name = 'goal'), 'Buy shoes', 0);
insert into public.rest_days (user_id, day) values (pg_temp.uid('alex'), current_date - 1);
insert into public.partnerships (user_a, invite_code, invite_expires_at)
values (pg_temp.uid('alex'), 'TEST-CODE', now() + interval '1 day');

select is_empty(
  $$ select table_name, privilege_type from information_schema.role_table_grants
     where table_schema = 'public' and grantee = 'anon' and privilege_type <> 'SELECT' $$,
  'signed-out callers can only read tables'
);

select is_empty(
  $$ select table_name, privilege_type from information_schema.role_table_grants
     where table_schema = 'public' and grantee = 'authenticated'
       and privilege_type in ('TRUNCATE', 'TRIGGER', 'REFERENCES') $$,
  'signed-in users get no TRUNCATE, TRIGGER or REFERENCES'
);

-- Every public function is reachable over the API, so signed-out callers must not run any.
select is_empty(
  $$ select p.oid::regprocedure from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     where n.nspname = 'public' and has_function_privilege('anon', p.oid, 'execute') $$,
  'signed-out callers can run no public function'
);

-- Signed-in users may use the private schema only for partner_id(), which policies call.
-- Functions get execute for everyone by default, so new private ones must revoke it.
select is(
  array(
    select p.oid::regprocedure::text from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'private' and has_function_privilege('authenticated', p.oid, 'execute')
  ),
  array['private.partner_id()'],
  'signed-in users can run no private function but partner_id()'
);

select ok(
  not has_function_privilege('authenticated', 'public.create_profile_for_new_user()', 'execute'),
  'signed-in users cannot run the new-user profile trigger directly'
);

-- Signed out.
select set_config('role', 'anon', true), set_config('request.jwt.claims', null, true);

select is_empty($$ select 1 from public.habits $$, 'a signed-out caller sees no habits');
select is_empty($$ select 1 from public.habit_logs $$, 'a signed-out caller sees no habit logs');
select is_empty($$ select 1 from public.goals $$, 'a signed-out caller sees no goals');
select is_empty($$ select 1 from public.goal_steps $$, 'a signed-out caller sees no camps');
select is_empty($$ select 1 from public.rest_days $$, 'a signed-out caller sees no rest days');
select is_empty($$ select 1 from public.partnerships $$, 'a signed-out caller sees no partnerships');

select throws_ok(
  $$ insert into public.habits (owner_id, title) values (pg_temp.uid('alex'), 'Planted') $$,
  '42501',
  null,
  'a signed-out caller cannot add habits'
);

select throws_ok(
  format(
    'insert into public.habit_logs (habit_id, day) values (%L, current_date)',
    (select id from seeded where name = 'habit')
  ),
  '42501',
  null,
  'a signed-out caller cannot log a habit'
);

select * from finish();
rollback;
