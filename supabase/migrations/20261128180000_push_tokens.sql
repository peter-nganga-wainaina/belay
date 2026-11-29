-- Push tokens: the Expo push token of each phone a user is signed in on, so the push sender (an
-- Edge Function with the service role) can reach them. Users register through
-- register_push_token(), which also takes the token from anyone else: a phone signed in by a new
-- user must stop getting the previous user's pushes. Signing out deletes the phone's row.

create table public.push_tokens (
  user_id uuid not null references public.profiles (id) on delete cascade,
  token text not null check (token ~ '^Expo(nent)?PushToken\[.+\]$'),
  platform text not null check (platform in ('ios', 'android')),
  created_at timestamptz not null default now(),
  primary key (user_id, token)
);

-- Finding a token's owner when another user registers it.
create index push_tokens_token_idx on public.push_tokens (token);

alter table public.push_tokens enable row level security;

create policy "Users can read their own push tokens"
  on public.push_tokens for select to authenticated
  using (user_id = (select auth.uid()));

create policy "Users can remove their own push tokens"
  on public.push_tokens for delete to authenticated
  using (user_id = (select auth.uid()));

revoke all on public.push_tokens from anon, authenticated;
grant select on public.push_tokens to anon, authenticated;
grant delete on public.push_tokens to authenticated;

create function public.register_push_token(token text, platform text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := (select auth.uid());
begin
  if me is null then
    raise exception 'Not signed in' using errcode = '42501';
  end if;
  if token !~ '^Expo(nent)?PushToken\[.+\]$' or platform not in ('ios', 'android') then
    raise exception 'Not an Expo push token from a phone' using errcode = '22023';
  end if;
  delete from public.push_tokens where push_tokens.token = register_push_token.token
    and user_id <> me;
  insert into public.push_tokens (user_id, token, platform)
  values (me, register_push_token.token, register_push_token.platform)
  on conflict on constraint push_tokens_pkey do update set platform = excluded.platform;
end;
$$;

revoke execute on function public.register_push_token(text, text) from public, anon;
grant execute on function public.register_push_token(text, text) to authenticated;
