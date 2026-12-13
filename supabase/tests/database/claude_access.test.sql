-- What Claude, connected through the sign-in server, may do: read what the user can see, and
-- change things only with full access. Its tokens carry a client_id; the app's don't.
begin;
select plan(20);

create temp table test_users (handle text primary key, id uuid not null default gen_random_uuid());
insert into test_users (handle) values ('alex'), ('sam');
grant select on test_users to public;
insert into auth.users (id, email) select id, handle || '-' || id || '@test.belay' from test_users;
create function pg_temp.uid(handle text) returns uuid language sql as $$
  select id from test_users where test_users.handle = uid.handle;
$$;

create temp table test_session (id uuid not null default gen_random_uuid());
insert into test_session default values;
grant select on test_session to public;
insert into auth.sessions (id, user_id) select id, pg_temp.uid('alex') from test_session;

-- Plays PostgREST: who is asking, then what for. Returns the SQLSTATE of a refusal, or null.
create function pg_temp.ask(client_id text, method text, path text) returns text
language plpgsql as $$
begin
  perform set_config('request.jwt.claims', jsonb_strip_nulls(jsonb_build_object(
    'sub', pg_temp.uid('alex'), 'role', 'authenticated',
    'session_id', (select id from test_session), 'client_id', client_id))::text, true);
  perform set_config('request.method', method, true);
  perform set_config('request.path', path, true);
  perform gate.check_claude_request();
  return null;
exception when others then
  return sqlstate;
end;
$$;

-- Every request there is: each table with each method, and each function signed-in users can call.
create temp view every_request as
  select method, '/' || relname as path
  from pg_class, unnest(array['GET', 'HEAD', 'POST', 'PATCH', 'PUT', 'DELETE']) method
  where relnamespace = 'public'::regnamespace and relkind in ('r', 'v')
  union all
  select method, '/rpc/' || proname
  from pg_proc, unnest(array['GET', 'POST']) method
  where pronamespace = 'public'::regnamespace
  union all select 'POST', '/rpc/graphql' union all select 'GET', '/';
grant select on every_request to public;

create temp table reads (request text);
insert into reads select method || ' /' || name
from unnest(array['GET', 'HEAD']) method,
  unnest(array['activity', 'claude_access', 'goal_steps', 'goals', 'habit_logs', 'habits',
    'partnerships', 'profiles', 'reactions', 'rest_days', 'tasks']) name;
insert into reads values ('POST /rpc/my_xp_wallet'), ('POST /rpc/partner_private_goal_count'),
  ('POST /rpc/refresh_my_streak'), ('POST /rpc/together_summary');
create temp table changes (request text);
insert into changes values ('POST /tasks'), ('PATCH /tasks'), ('POST /habits'), ('PATCH /habits'),
  ('POST /habit_logs'), ('DELETE /habit_logs'), ('PATCH /goals'), ('PATCH /goal_steps'),
  ('POST /rpc/create_goal'), ('POST /rpc/add_goal_step'), ('POST /rpc/move_goal_step'),
  ('POST /rpc/complete_goal_step');
grant select on reads, changes to public;

set local role authenticated;

select is(
  (select count(*)::int from every_request where pg_temp.ask(null, method, path) is not null), 0,
  'the app''s own requests are never stopped here'
);

-- Nothing chosen yet.
select set_eq(
  $$ select method || ' ' || path from every_request where pg_temp.ask('claude', method, path) is null $$,
  'select request from reads',
  'before a choice is made, Claude can only read'
);
select is(pg_temp.ask('claude', 'POST', '/tasks'), 'BL005', 'a change says Claude is read-only');
select is(pg_temp.ask('claude', 'DELETE', '/tasks'), 'BL006', 'a delete is never allowed');

-- The app (no client_id) saves the choice.
select is(pg_temp.ask(null, 'POST', '/claude_access'), null, 'the app may set the choice');
select lives_ok('insert into public.claude_access (can_change) values (true)', 'the user chooses full access');
select set_eq(
  $$ select method || ' ' || path from every_request where pg_temp.ask('claude', method, path) is null $$,
  'select request from reads union all select request from changes',
  'with full access, Claude can read and make only the agreed changes'
);
select is(pg_temp.ask('claude', 'PATCH', '/claude_access'), 'BL006', 'Claude can''t change its own access');
select is(pg_temp.ask('claude', 'POST', '/rpc/leave_partnership'), 'BL006', 'Claude can''t leave a partnership');
select is(pg_temp.ask('claude', 'POST', '/rpc/send_partner_action'), 'BL006', 'Claude can''t nudge');
select is(pg_temp.ask('claude', 'GET', '/push_tokens'), 'BL006', 'Claude can''t read push tokens');

-- Back to read-only.
select lives_ok('update public.claude_access set can_change = false', 'the user goes back to read-only');
select is(pg_temp.ask('claude', 'POST', '/tasks'), 'BL005', 'and the next change is refused');

-- One user's choice is theirs alone.
select throws_ok(
  $$ insert into public.claude_access (user_id, can_change) values (pg_temp.uid('sam'), true) $$,
  '42501', null, 'nobody can choose for someone else'
);
select set_config('request.jwt.claims',
  jsonb_build_object('sub', pg_temp.uid('sam'), 'role', 'authenticated')::text, true);
select is_empty('select * from public.claude_access', 'nobody sees someone else''s choice');
select is_empty(
  'update public.claude_access set can_change = true returning 1', 'nobody changes someone else''s choice'
);

-- Disconnecting deletes the session; its token has up to an hour left.
reset role;
delete from auth.sessions where id = (select id from test_session);
set local role authenticated;
select is(pg_temp.ask('claude', 'GET', '/tasks'), 'PT401', 'a disconnected Claude is refused at once');
select is(pg_temp.ask(null, 'GET', '/tasks'), null, 'which never affects the app');

reset role;
select ok(
  (select 'pgrst.db_pre_request=gate.check_claude_request' = any (rolconfig)
   from pg_roles where rolname = 'authenticator'),
  'the API runs the check before every request'
);

select set_eq(
  $$ select proname::text from pg_proc where pronamespace = 'gate'::regnamespace $$,
  array['check_claude_request'],
  'the schema every caller can use holds only the check'
);

select * from finish();
rollback;
