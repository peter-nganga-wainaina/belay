-- One-off to-dos with an optional due date. A task is shared with the partner or private;
-- partner access arrives with partnerships in Milestone 3, so for now only the owner can
-- reach a task.
create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null check (length(trim(title)) > 0),
  due_date date,
  shared boolean not null default false,
  done_at timestamptz,
  -- Not in the spec's data model; open tasks need a stable order when due dates tie.
  created_at timestamptz not null default now()
);

create index tasks_owner_id_idx on public.tasks (owner_id);

alter table public.tasks enable row level security;

-- (select auth.uid()) is evaluated once per query instead of once per row.
create policy "Owners can read their own tasks"
  on public.tasks for select to authenticated
  using (owner_id = (select auth.uid()));

create policy "Owners can add their own tasks"
  on public.tasks for insert to authenticated
  with check (owner_id = (select auth.uid()));

create policy "Owners can change their own tasks"
  on public.tasks for update to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

create policy "Owners can delete their own tasks"
  on public.tasks for delete to authenticated
  using (owner_id = (select auth.uid()));
