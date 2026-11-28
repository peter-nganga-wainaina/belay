-- Nudges and cheers: a paired user sends one to their partner, saved as activity that the partner
-- sees (the push itself comes later). One nudge per hour; cheers aren't limited.
begin;
select plan(13);

create temp table test_users (handle text primary key, id uuid not null default gen_random_uuid());
insert into test_users (handle) values ('alex'), ('sam'), ('casey');
grant select on test_users to public;

insert into auth.users (id, email)
select id, handle || '-' || id || '@test.belay' from test_users;

create function pg_temp.uid(handle text) returns uuid language sql as $$
  select id from test_users where test_users.handle = uid.handle;
$$;

create function pg_temp.sign_in_as(handle text) returns void language sql as $$
  select set_config('role', 'authenticated', true),
         set_config('request.jwt.claims', json_build_object('sub', pg_temp.uid(handle), 'role', 'authenticated')::text, true);
$$;

create temp table invite (code text);
grant select, insert, delete on invite to public;

create function pg_temp.pair(inviter text, joiner text) returns void language plpgsql as $$
begin
  perform pg_temp.sign_in_as(inviter);
  delete from invite;
  insert into invite select public.create_invite();
  perform pg_temp.sign_in_as(joiner);
  perform public.join_partnership((select code from invite));
end;
$$;

-- Without a partner there is no one to nudge.
select pg_temp.sign_in_as('alex');
select throws_ok(
  $$ select public.send_partner_action('nudge') $$,
  'BL003', null, 'without a partner, a nudge is refused'
);

select pg_temp.pair('alex', 'sam');
select pg_temp.sign_in_as('alex');

select lives_ok($$ select public.send_partner_action('nudge') $$, 'a paired user can nudge');
select is(
  (select array[kind, ref_id::text] from public.activity where actor_id = pg_temp.uid('alex')),
  array['nudge', pg_temp.uid('sam')::text],
  'the nudge is saved as the user''s activity, addressed to the partner'
);

select pg_temp.sign_in_as('sam');
select is(
  (select count(*)::int from public.activity where kind = 'nudge' and actor_id = pg_temp.uid('alex')),
  1,
  'the partner sees the nudge'
);

select pg_temp.sign_in_as('alex');
select throws_ok(
  $$ select public.send_partner_action('nudge') $$,
  'BL004', null, 'a second nudge within the hour is refused'
);

-- An hour on, nudging works again.
reset role;
update public.activity set created_at = now() - interval '61 minutes' where kind = 'nudge';
select pg_temp.sign_in_as('alex');
select lives_ok($$ select public.send_partner_action('nudge') $$, 'after an hour, the user can nudge again');

select lives_ok(
  $$ select public.send_partner_action('cheer'); select public.send_partner_action('cheer') $$,
  'cheers are not limited'
);
select is(
  (select count(*)::int from public.activity where kind = 'cheer'),
  2,
  'each cheer is saved'
);

select throws_ok(
  $$ select public.send_partner_action('habit_done') $$,
  '22023', null, 'only nudges and cheers can be sent'
);

select pg_temp.sign_in_as('casey');
select is(
  (select count(*)::int from public.activity where kind in ('nudge', 'cheer')),
  0,
  'someone who isn''t the partner sees no nudges or cheers'
);

-- Partners change: a nudge stays with the person it was for.
select pg_temp.sign_in_as('sam');
select public.leave_partnership();
select pg_temp.pair('casey', 'alex');
select pg_temp.sign_in_as('casey');
select is(
  (select count(*)::int from public.activity where kind in ('nudge', 'cheer')),
  0,
  'a new partner doesn''t see nudges and cheers sent to someone before them'
);
select pg_temp.sign_in_as('alex');
select lives_ok(
  $$ select public.send_partner_action('nudge') $$,
  'the hour counts per partner: the user can nudge a new partner straight away'
);

set local role anon;
select set_config('request.jwt.claims', '', true);
select throws_ok(
  $$ select public.send_partner_action('nudge') $$,
  '42501', null, 'signed out, nothing can be sent'
);

select * from finish();
rollback;
