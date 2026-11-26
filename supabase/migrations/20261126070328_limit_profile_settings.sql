-- Settings lets users change their name, time zone and rest days (0 to 3 a week). Only
-- those columns are writable, so nothing else about a profile can be changed from the app.

alter table public.profiles
  drop constraint profiles_rest_days_per_week_check,
  add constraint profiles_rest_days_per_week_check check (rest_days_per_week between 0 and 3);

revoke update on public.profiles from anon, authenticated;
grant update (name, time_zone, rest_days_per_week) on public.profiles to authenticated;
