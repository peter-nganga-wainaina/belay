-- What Claude may do in Belay. Claude signs in as the user through Supabase's sign-in server, so
-- Row Level Security already limits it to what the user can see. But sign-in scopes don't limit
-- database access, so without this its token could do anything the user can. Here every request
-- with such a token is checked against a list of what Claude may do; anything not on the list,
-- tables and functions added later included, is refused.

-- The user's choice. No row means read-only.
create table public.claude_access (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  can_change boolean not null default false
);

alter table public.claude_access enable row level security;

create policy "Users can read their own choice"
  on public.claude_access for select to authenticated
  using (user_id = (select auth.uid()));

create policy "Users can make their own choice"
  on public.claude_access for insert to authenticated
  with check (user_id = (select auth.uid()));

create policy "Users can change their own choice"
  on public.claude_access for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

revoke all on public.claude_access from anon, authenticated;
grant select on public.claude_access to anon, authenticated;
grant insert, update on public.claude_access to authenticated;

-- Its own schema, because every caller must be able to run the check, signed out included, and
-- the private schema stays closed to them.
create schema gate;

-- Runs before every API request (pgrst.db_pre_request below). Only tokens issued through the
-- sign-in server carry a client_id, so the app's own requests return on the first line.
-- Security definer, because API roles can't read auth.sessions.
create function gate.check_claude_request() returns void
language plpgsql stable security definer set search_path = '' as $$
declare
  claims jsonb := auth.jwt();
  method text := current_setting('request.method', true);
  path text := current_setting('request.path', true);
begin
  if claims ->> 'client_id' is null then
    return;
  end if;

  -- Disconnecting Claude deletes its session, but its token stays in date for up to an hour.
  if not exists (
    select 1 from auth.sessions where id = (claims ->> 'session_id')::uuid
  ) then
    raise exception 'Claude is no longer connected to Belay' using errcode = 'PT401';
  end if;

  -- Reading what the user can see. The functions only work things out, as opening the app does.
  if method in ('GET', 'HEAD') and path in (
    '/activity', '/claude_access', '/goal_steps', '/goals', '/habit_logs', '/habits',
    '/partnerships', '/profiles', '/reactions', '/rest_days', '/tasks'
  ) or method = 'POST' and path in (
    '/rpc/my_xp_wallet', '/rpc/partner_private_goal_count', '/rpc/refresh_my_streak',
    '/rpc/together_summary'
  ) then
    return;
  end if;

  -- Ticking, adding and editing, with full access. Row Level Security keeps these to the user's
  -- own things. Deleting a habit log is unticking.
  if method || ' ' || path in (
    'POST /tasks', 'PATCH /tasks', 'POST /habits', 'PATCH /habits',
    'POST /habit_logs', 'DELETE /habit_logs', 'PATCH /goals', 'PATCH /goal_steps',
    'POST /rpc/create_goal', 'POST /rpc/add_goal_step', 'POST /rpc/move_goal_step',
    'POST /rpc/complete_goal_step'
  ) then
    if exists (
      select 1 from public.claude_access
      where user_id = (claims ->> 'sub')::uuid and can_change
    ) then
      return;
    end if;
    raise exception 'Claude has read-only access to Belay' using errcode = 'BL005';
  end if;

  raise exception 'Claude can''t do that in Belay' using errcode = 'BL006';
end;
$$;

revoke execute on function gate.check_claude_request() from public;
grant usage on schema gate to anon, authenticated, service_role;
grant execute on function gate.check_claude_request() to anon, authenticated, service_role;

alter role authenticator set pgrst.db_pre_request = 'gate.check_claude_request';
notify pgrst, 'reload config';
