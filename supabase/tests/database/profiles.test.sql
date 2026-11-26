-- Profiles: one per user, created automatically at sign-up from the details the app sends
-- (name and IANA time zone). Every date-based feature reads the time zone, so an invalid one
-- is rejected rather than stored. Partner read access arrives in Milestone 3.
begin;
select plan(20);

-- Fresh users with random ids, so the tests pass whatever data the database already holds.
create temp table test_users (handle text primary key, id uuid not null default gen_random_uuid());
insert into test_users (handle) values ('alex'), ('sam'), ('casey'), ('dee'), ('extra');
grant select on test_users to public;

create function pg_temp.uid(handle text) returns uuid language sql as $$
  select id from test_users where test_users.handle = uid.handle;
$$;

create function pg_temp.sign_in_as(handle text) returns void language sql as $$
  select set_config('role', 'authenticated', true),
         set_config('request.jwt.claims', json_build_object('sub', pg_temp.uid(handle), 'role', 'authenticated')::text, true);
$$;

-- Supabase Auth writes new users as supabase_auth_admin, which cannot write profiles, so
-- the trigger must run with its owner's rights. (The test runner may not switch to that
-- role to try it directly; the app's sign-up exercises it for real.)
select is_definer(
  'public', 'create_profile_for_new_user', '{}'::name[],
  'the sign-up trigger runs with its owner''s rights'
);

select ok(
  not has_table_privilege('supabase_auth_admin', 'public.profiles', 'insert'),
  'the auth role cannot write profiles itself'
);

-- Sign-up, as the app does it: name and time zone in the user metadata.
insert into auth.users (id, email, raw_user_meta_data)
values
  (pg_temp.uid('alex'), 'alex-' || pg_temp.uid('alex') || '@test.belay',
   '{"name": "Alex", "time_zone": "Pacific/Auckland"}'),
  (pg_temp.uid('sam'), 'sam-' || pg_temp.uid('sam') || '@test.belay',
   '{"name": "Sam", "time_zone": "America/Los_Angeles"}');

select is(
  (select name from public.profiles where id = pg_temp.uid('alex')),
  'Alex',
  'signing up creates a profile with the name given'
);

select is(
  (select time_zone from public.profiles where id = pg_temp.uid('alex')),
  'Pacific/Auckland',
  'signing up stores the time zone given'
);

select is(
  (select rest_days_per_week from public.profiles where id = pg_temp.uid('alex')),
  1,
  'a new profile gets one rest day per week'
);

-- A user created without details (e.g. by hand in Studio) still gets a usable profile.
insert into auth.users (id, email)
values (pg_temp.uid('casey'), 'casey@test.belay');

select results_eq(
  $$ select name, time_zone from public.profiles where id = pg_temp.uid('casey') $$,
  $$ values ('casey'::text, 'UTC'::text) $$,
  'a user created without details gets their email name and UTC'
);

select throws_ok(
  $$ insert into auth.users (id, email, raw_user_meta_data)
     values (pg_temp.uid('dee'), 'dee@test.belay',
             '{"name": "Dee", "time_zone": "Mars/Olympus_Mons"}') $$,
  '23514',
  null,
  'signing up with an invalid time zone fails'
);

select pg_temp.sign_in_as('alex');

select results_eq(
  $$ select name from public.profiles $$,
  $$ values ('Alex'::text) $$,
  'a user sees only their own profile'
);

select lives_ok(
  $$ update public.profiles set name = 'Alex R', time_zone = 'Europe/London', rest_days_per_week = 2
     where id = pg_temp.uid('alex') $$,
  'a user can change their name, time zone and rest days'
);

select throws_ok(
  $$ update public.profiles set time_zone = 'Nowhere/Land' where id = pg_temp.uid('alex') $$,
  '23514',
  null,
  'a user cannot set an invalid time zone'
);

select throws_ok(
  $$ update public.profiles set rest_days_per_week = 8 where id = pg_temp.uid('alex') $$,
  '23514',
  null,
  'rest days per week cannot exceed 7'
);

select throws_ok(
  $$ update public.profiles set rest_days_per_week = 4 where id = pg_temp.uid('alex') $$,
  '23514',
  null,
  'rest days per week cannot exceed 3, the most Settings offers'
);

select lives_ok(
  $$ update public.profiles set rest_days_per_week = 0 where id = pg_temp.uid('alex') $$,
  'a user can turn rest days off'
);

select throws_ok(
  $$ update public.profiles set created_at = now() - interval '1 year' where id = pg_temp.uid('alex') $$,
  '42501',
  null,
  'a user cannot change when their profile was created'
);

select throws_ok(
  $$ update public.profiles set avatar_color = '#000000' where id = pg_temp.uid('alex') $$,
  '42501',
  null,
  'a user cannot change columns Settings does not offer yet'
);

update public.profiles set name = 'Hijacked' where id = pg_temp.uid('sam');

select throws_ok(
  $$ insert into public.profiles (id, name, time_zone) values (pg_temp.uid('extra'), 'Extra', 'UTC') $$,
  '42501',
  null,
  'a user cannot create profiles directly'
);

delete from public.profiles where id = pg_temp.uid('alex');

-- Check the attempts above as the database owner, who bypasses RLS.
select set_config('role', 'postgres', true);

select is(
  (select name from public.profiles where id = pg_temp.uid('sam')),
  'Sam',
  'a user cannot change someone else''s profile'
);

select is(
  (select count(*) from public.profiles where id = pg_temp.uid('alex')),
  1::bigint,
  'a user cannot delete their profile'
);

select set_config('role', 'anon', true), set_config('request.jwt.claims', null, true);

select is_empty(
  $$ select 1 from public.profiles $$,
  'an anonymous caller sees no profiles'
);

select set_config('role', 'postgres', true);

delete from auth.users where id = pg_temp.uid('sam');

select is_empty(
  $$ select 1 from public.profiles where id = pg_temp.uid('sam') $$,
  'deleting a user deletes their profile'
);

select * from finish();
rollback;
