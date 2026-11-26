-- Editing and archiving habits (2.8c). A day's streak depends on which habits existed and
-- weren't yet archived that day, so a habit's history must not be rewritten from the app:
-- only the database stamps archived_at, and habits are archived rather than deleted.
-- (Deleting the user still removes their habits, through the cascade from auth.users.)
revoke update, delete on public.habits from anon, authenticated;
grant update (title, minutes, remind_at, shared) on public.habits to authenticated;

drop policy "Owners can delete their own habits" on public.habits;

-- Security definer because clients can't write archived_at; it checks the caller owns the
-- habit, and fails the same way whether the habit is someone else's, missing or already archived.
create function public.archive_habit(target_habit_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.habits set archived_at = now()
  where id = target_habit_id
    and owner_id = (select auth.uid())
    and archived_at is null;
  if not found then
    raise exception 'Habit not found' using errcode = 'P0002';
  end if;
end;
$$;

revoke execute on function public.archive_habit(uuid) from public, anon;
grant execute on function public.archive_habit(uuid) to authenticated;
