-- Partnerships: two users who keep each other accountable. One makes an invite code, the other
-- enters it. A row with no user_b is a waiting invite; once joined, the code is gone. Each user
-- has at most one partnership, waiting or joined. Rows change only through the functions below.

create table public.partnerships (
  id uuid primary key default gen_random_uuid(),
  user_a uuid not null references auth.users (id) on delete cascade,
  user_b uuid references auth.users (id) on delete cascade,
  invite_code text unique,
  invite_expires_at timestamptz,
  created_at timestamptz not null default now(),
  joined_at timestamptz,
  constraint partnerships_two_different_users check (user_a <> user_b),
  constraint partnerships_waiting_or_joined check (
    (user_b is null and invite_code is not null and invite_expires_at is not null and joined_at is null)
    or (user_b is not null and invite_code is null and joined_at is not null)
  )
);

-- One partnership per user on each side; the functions also stop a user being on both sides.
create unique index partnerships_user_a_idx on public.partnerships (user_a);
create unique index partnerships_user_b_idx on public.partnerships (user_b);

alter table public.partnerships enable row level security;

create policy "Users can read their own partnership"
  on public.partnerships for select to authenticated
  using ((select auth.uid()) in (user_a, user_b));

revoke all on public.partnerships from anon, authenticated;
grant select on public.partnerships to anon, authenticated;

-- The caller's partner, or null. Policies on other tables use it; it reads partnerships under
-- the caller's own policy, so it can only ever find the caller's partner. The private schema
-- is not exposed by the API, so this is reachable only from inside policies and functions.
create function private.partner_id() returns uuid
language sql stable set search_path = '' as $$
  select case when user_a = (select auth.uid()) then user_b else user_a end
  from public.partnerships
  where (select auth.uid()) in (user_a, user_b) and user_b is not null;
$$;

grant usage on schema private to authenticated;
revoke execute on function private.partner_id() from public, anon;
grant execute on function private.partner_id() to authenticated;

create policy "Partners can read each other's profile"
  on public.profiles for select to authenticated
  using (id = (select private.partner_id()));

-- Taken by every function that changes partnerships, so two people joining at once can't both
-- end up partnered with the same user. With two users, one lock for everything is plenty.
create function private.lock_partnerships() returns void
language sql set search_path = '' as $$
  select pg_advisory_xact_lock(hashtext('belay.partnerships'));
$$;

-- Eight characters in two groups of four, from letters and digits that can't be mistaken for
-- each other (no 0/O, 1/I/L). gen_random_uuid() is cryptographically random.
create function private.new_invite_code() returns text
language plpgsql volatile set search_path = '' as $$
declare
  alphabet constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  bytes bytea := uuid_send(gen_random_uuid());
  code text := '';
begin
  for i in 0..7 loop
    code := code || substr(alphabet, get_byte(bytes, i) % length(alphabet) + 1, 1);
    if i = 3 then
      code := code || '-';
    end if;
  end loop;
  return code;
end;
$$;

-- Accepts what people type: any case, with a space, a dash or nothing between the groups.
create function private.normalise_invite_code(typed text) returns text
language sql immutable set search_path = '' as $$
  select case when length(cleaned) = 8 then substr(cleaned, 1, 4) || '-' || substr(cleaned, 5, 4) else cleaned end
  from (select upper(regexp_replace(coalesce(typed, ''), '[^A-Za-z0-9]', '', 'g')) as cleaned) typed_code;
$$;

create function private.has_partner(target_user uuid) returns boolean
language sql stable set search_path = '' as $$
  select exists (
    select 1 from public.partnerships
    where target_user in (user_a, user_b) and user_b is not null
  );
$$;

-- The functions clients call. Security definer, because clients can't write partnerships
-- directly. Errors: P0002 the code doesn't work (unknown, used, replaced or expired), BL001
-- it is the caller's own code, BL002 the caller already has a partner.

create function public.create_invite() returns text
language plpgsql security definer set search_path = '' as $$
declare
  me constant uuid := (select auth.uid());
  code text;
begin
  perform private.lock_partnerships();
  if private.has_partner(me) then
    raise exception 'You already have a partner' using errcode = 'BL002';
  end if;
  delete from public.partnerships where user_a = me;
  loop
    code := private.new_invite_code();
    exit when not exists (select 1 from public.partnerships where invite_code = code);
  end loop;
  insert into public.partnerships (user_a, invite_code, invite_expires_at)
  values (me, code, now() + interval '7 days');
  return code;
end;
$$;

create function public.join_partnership(code text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  me constant uuid := (select auth.uid());
  invite public.partnerships;
begin
  perform private.lock_partnerships();
  if private.has_partner(me) then
    raise exception 'You already have a partner' using errcode = 'BL002';
  end if;
  select * into invite from public.partnerships
  where invite_code = private.normalise_invite_code(code) and invite_expires_at > now()
  for update;
  if not found then
    raise exception 'Invite code not found' using errcode = 'P0002';
  end if;
  if invite.user_a = me then
    raise exception 'That is your own invite code' using errcode = 'BL001';
  end if;
  delete from public.partnerships where user_a = me;
  update public.partnerships
  set user_b = me, invite_code = null, invite_expires_at = null, joined_at = now()
  where id = invite.id;
  return invite.id;
end;
$$;

-- Leaving deletes the partnership, waiting or joined; each user keeps all their own items.
create function public.leave_partnership() returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform private.lock_partnerships();
  delete from public.partnerships where (select auth.uid()) in (user_a, user_b);
end;
$$;

revoke execute on function private.lock_partnerships(), private.new_invite_code(),
  private.normalise_invite_code(text), private.has_partner(uuid)
  from public, anon, authenticated;
revoke execute on function public.create_invite(), public.join_partnership(text),
  public.leave_partnership() from public, anon;
grant execute on function public.create_invite(), public.join_partnership(text),
  public.leave_partnership() to authenticated;
