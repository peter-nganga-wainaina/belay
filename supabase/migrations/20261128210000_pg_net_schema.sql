-- pg_net was created in the public schema, which the API exposes; Supabase keeps extensions in
-- `extensions`. pg_net can't be moved, so it is made again there. Its functions stay in the `net`
-- schema either way, and the push trigger looks them up when it runs, so it is unaffected. Only
-- requests still queued at this moment are lost.
drop extension pg_net;
create extension pg_net with schema extensions;
