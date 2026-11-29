-- Removing tokens Expo reports as gone (the app was deleted, or the phone reset). Each push request
-- is remembered with its tokens in the order sent; Expo answers with one ticket per message in the
-- same order, and pg_net keeps the answer for 6 hours. Answers are read just before the next push
-- goes out, so no scheduled job is needed. Errors Expo only reports later, in receipts, aren't
-- read: a token that fails that way is caught by a later ticket.

create table private.push_requests (
  request_id bigint primary key,
  tokens text[] not null,
  created_at timestamptz not null default now()
);

alter table private.push_requests enable row level security;
revoke all on private.push_requests from public, anon, authenticated;

create function private.remove_gone_push_tokens() returns void
language plpgsql security definer set search_path = '' as $$
begin
  with answered as (
    select push_requests.tokens, (response.content::jsonb) -> 'data' as tickets
    from private.push_requests
    join net._http_response as response on response.id = push_requests.request_id
    where response.status_code = 200 and response.content_type like 'application/json%'
  ),
  gone as (
    select answered.tokens[ticket.position] as token
    from answered,
      jsonb_array_elements(answered.tickets) with ordinality as ticket(body, position)
    where ticket.body -> 'details' ->> 'error' = 'DeviceNotRegistered'
  )
  delete from public.push_tokens where token in (select token from gone);

  -- Answered, or too old for pg_net to still hold the answer.
  delete from private.push_requests
  where exists (select 1 from net._http_response where id = push_requests.request_id)
    or created_at < now() - interval '6 hours';
end;
$$;

create or replace function private.send_activity_pushes() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  messages jsonb;
  tokens text[];
  request_id bigint;
begin
  perform private.remove_gone_push_tokens();
  select
    jsonb_agg(jsonb_build_object(
      'to', token, 'title', title, 'body', body, 'data', data, 'sound', 'default'
    ) order by token),
    array_agg(token order by token)
  into messages, tokens
  from private.activity_pushes(new.id);
  if messages is not null then
    request_id := net.http_post(
      url := 'https://exp.host/--/api/v2/push/send',
      body := messages,
      headers := '{"Content-Type": "application/json", "Accept": "application/json"}'
    );
    insert into private.push_requests (request_id, tokens) values (request_id, tokens);
  end if;
  return null;
exception when others then
  -- A push that can't be sent must never stop the nudge or tick it's about from being saved.
  raise warning 'Could not send pushes for activity %: %', new.id, sqlerrm;
  return null;
end;
$$;

revoke execute on function private.remove_gone_push_tokens() from public;
