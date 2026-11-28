-- Partnerships: one user makes an invite code, the other enters it, and from then on they are
-- partners until either leaves. A user has at most one partnership, waiting or joined, and only
-- the two users in it can see it or each other's profile.
begin;
select plan(28);

create temp table test_users (handle text primary key, id uuid not null default gen_random_uuid());
insert into test_users (handle) values ('alex'), ('sam'), ('casey'), ('dee');
grant select on test_users to public;

insert into auth.users (id, email)
select id, handle || '-' || id || '@test.belay' from test_users;

create temp table saved (name text primary key, code text not null);
grant select, insert, update on saved to public;

create function pg_temp.uid(handle text) returns uuid language sql as $$
  select id from test_users where test_users.handle = uid.handle;
$$;

create function pg_temp.sign_in_as(handle text) returns void language sql as $$
  select set_config('role', 'authenticated', true),
         set_config('request.jwt.claims', json_build_object('sub', pg_temp.uid(handle), 'role', 'authenticated')::text, true);
$$;

create function pg_temp.code(key text) returns text language sql as $$
  select code from saved where name = key;
$$;

create function pg_temp.sees_profile_of(handle text) returns boolean language sql as $$
  select exists (select 1 from public.profiles where id = pg_temp.uid(handle));
$$;

-- Making an invite.
select pg_temp.sign_in_as('alex');
insert into saved select 'first', public.create_invite();

select matches(
  pg_temp.code('first'),
  '^[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{4}-[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{4}$',
  'an invite code is eight characters without look-alikes, in two groups of four'
);

select is(
  (select count(*)::int from public.partnerships),
  1,
  'the inviter sees their waiting invite'
);

select is(
  (select invite_code from public.partnerships),
  pg_temp.code('first'),
  'the waiting invite shows its code'
);

select ok(
  (select invite_expires_at between now() + interval '6 days 23 hours' and now() + interval '7 days 1 hour'
   from public.partnerships),
  'an invite lasts seven days'
);

insert into saved select 'second', public.create_invite();

select isnt(pg_temp.code('second'), pg_temp.code('first'), 'making a new invite gives a new code');

select is(
  (select count(*)::int from public.partnerships),
  1,
  'a new invite replaces the old one'
);

select throws_ok(
  $$ insert into public.partnerships (user_a, invite_code, invite_expires_at)
     values (auth.uid(), 'AAAA-AAAA', now() + interval '1 day') $$,
  '42501', null, 'partnerships cannot be written directly'
);

select throws_ok(
  format($$ select public.join_partnership(%L) $$, pg_temp.code('second')),
  'BL001', null, 'a user cannot join their own invite'
);

-- Someone else can't see the invite, and Alex's profile stays hidden from them.
select pg_temp.sign_in_as('sam');

select is_empty($$ select * from public.partnerships $$, 'other users cannot see an invite');
select ok(not pg_temp.sees_profile_of('alex'), 'an invite alone does not show the inviter''s profile');

select throws_ok(
  format($$ select public.join_partnership(%L) $$, pg_temp.code('first')),
  'P0002', null, 'a replaced code no longer works'
);

select throws_ok(
  $$ select public.join_partnership('ZZZZ-ZZZZ') $$,
  'P0002', null, 'an unknown code is refused'
);

-- Sam had an invite of their own; joining Alex's replaces it.
insert into saved select 'sams', public.create_invite();

select lives_ok(
  format($$ select public.join_partnership(%L) $$, lower(replace(pg_temp.code('second'), '-', ' '))),
  'a code can be typed in lower case and with a space instead of the dash'
);

select is(
  (select array[user_a, user_b] from public.partnerships),
  array[pg_temp.uid('alex'), pg_temp.uid('sam')],
  'joining makes the two users partners, and their own invite is gone'
);

select is(
  (select invite_code from public.partnerships),
  null,
  'a joined partnership has no code left to use'
);

select ok(pg_temp.sees_profile_of('alex'), 'a partner can read the other''s profile');

select pg_temp.sign_in_as('alex');
select ok(pg_temp.sees_profile_of('sam'), 'the inviter can read the new partner''s profile');

select throws_ok(
  $$ select public.create_invite() $$,
  'BL002', null, 'a user with a partner cannot make an invite'
);

-- Casey and Dee: one partner per user, and used or expired codes don't work.
select pg_temp.sign_in_as('casey');
insert into saved select 'caseys', public.create_invite();

select is_empty(
  $$ select * from public.partnerships where pg_temp.uid('alex') in (user_a, user_b) $$,
  'other users cannot see a joined partnership'
);
select ok(not pg_temp.sees_profile_of('alex'), 'other users cannot read a partner''s profile');

select pg_temp.sign_in_as('sam');
select throws_ok(
  format($$ select public.join_partnership(%L) $$, pg_temp.code('caseys')),
  'BL002', null, 'a user with a partner cannot join another invite'
);

select pg_temp.sign_in_as('dee');
select throws_ok(
  format($$ select public.join_partnership(%L) $$, pg_temp.code('second')),
  'P0002', null, 'a code that was used cannot be used again'
);

reset role;
update public.partnerships set invite_expires_at = now() - interval '1 minute'
where user_a = pg_temp.uid('casey');

select pg_temp.sign_in_as('dee');
select throws_ok(
  format($$ select public.join_partnership(%L) $$, pg_temp.code('caseys')),
  'P0002', null, 'an expired code is refused'
);

-- Leaving.
select pg_temp.sign_in_as('sam');
select lives_ok($$ select public.leave_partnership() $$, 'either partner can leave');
select is_empty($$ select * from public.partnerships $$, 'after leaving, the partnership is gone');
select ok(not pg_temp.sees_profile_of('alex'), 'after leaving, the partner''s profile is hidden again');

select pg_temp.sign_in_as('alex');
select ok(not pg_temp.sees_profile_of('sam'), 'the one left behind cannot see the other''s profile either');
select lives_ok($$ select public.create_invite() $$, 'after a partner leaves, a user can invite again');

select * from finish();
rollback;
