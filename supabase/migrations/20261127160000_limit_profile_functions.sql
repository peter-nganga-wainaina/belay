-- Every function in the public schema can be called over the API, so callers keep only what they
-- need. The profile trigger runs when a user signs up, which needs no EXECUTE grant, so nobody
-- may call it directly. The time zone check runs inside the profiles check constraint, so
-- signed-in users saving their settings still need it; signed-out callers never save a profile.
revoke execute on function public.create_profile_for_new_user() from public, anon, authenticated;

revoke execute on function public.is_valid_time_zone(text) from public, anon;
grant execute on function public.is_valid_time_zone(text) to authenticated;
