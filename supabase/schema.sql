create extension if not exists "pgcrypto";

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique not null,
  created_at timestamptz not null default now()
);

create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  module_code text not null,
  deadline_at timestamptz not null,
  estimated_minutes integer not null,
  priority text not null default 'medium',
  status text not null default 'pending',
  completed_at timestamptz,
  rescheduled_count integer not null default 0,
  created_at timestamptz not null default now()
);

alter table public.tasks
add column if not exists module_code text;

alter table public.tasks
add column if not exists deadline_at timestamptz;

alter table public.tasks
add column if not exists estimated_minutes integer;

alter table public.tasks
add column if not exists priority text not null default 'medium';

alter table public.tasks
add column if not exists completed_at timestamptz;

alter table public.tasks
add column if not exists rescheduled_count integer not null default 0;

do $$
begin
  if exists (
    select 1
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'tasks'
      and column_name = 'due_at'
  ) then
    execute 'update public.tasks set deadline_at = due_at::timestamptz where deadline_at is null and due_at is not null';
  end if;
end $$;

update public.tasks
set
  module_code = coalesce(nullif(trim(module_code), ''), 'GENERAL'),
  deadline_at = coalesce(deadline_at, created_at),
  estimated_minutes = coalesce(estimated_minutes, 60),
  priority = coalesce(nullif(priority, ''), 'medium'),
  status = case
    when status = 'completed' then 'completed'
    when coalesce(deadline_at, created_at) < now() then 'overdue'
    else 'pending'
  end,
  rescheduled_count = coalesce(rescheduled_count, 0)
where
  module_code is null
  or nullif(trim(module_code), '') is null
  or deadline_at is null
  or estimated_minutes is null
  or priority is null
  or priority = ''
  or rescheduled_count is null
  or (status <> 'completed' and coalesce(deadline_at, created_at) < now() and status <> 'overdue')
  or (status <> 'completed' and coalesce(deadline_at, created_at) >= now() and status <> 'pending');

alter table public.tasks
alter column module_code set not null,
alter column deadline_at set not null,
alter column estimated_minutes set not null;

alter table public.tasks
drop constraint if exists tasks_priority_check;

alter table public.tasks
add constraint tasks_priority_check
check (priority in ('low', 'medium', 'high', 'urgent'));

alter table public.tasks
drop constraint if exists tasks_status_check;

alter table public.tasks
add constraint tasks_status_check
check (status in ('pending', 'completed', 'overdue'));

alter table public.tasks
drop constraint if exists tasks_estimated_minutes_check;

alter table public.tasks
add constraint tasks_estimated_minutes_check
check (estimated_minutes > 0);

alter table public.tasks
drop constraint if exists tasks_rescheduled_count_check;

alter table public.tasks
add constraint tasks_rescheduled_count_check
check (rescheduled_count >= 0);

create table if not exists public.focus_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  task_id uuid references public.tasks(id) on delete set null,
  module_code text,
  planned_minutes integer,
  actual_minutes integer,
  completed boolean not null default true,
  interruption_count integer not null default 0,
  duration_seconds integer not null,
  started_at timestamptz not null,
  ended_at timestamptz,
  interrupted boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.focus_sessions
add column if not exists task_id uuid references public.tasks(id) on delete set null;

alter table public.focus_sessions
add column if not exists module_code text;

alter table public.focus_sessions
add column if not exists planned_minutes integer;

alter table public.focus_sessions
add column if not exists actual_minutes integer;

alter table public.focus_sessions
add column if not exists completed boolean not null default true;

alter table public.focus_sessions
add column if not exists interruption_count integer not null default 0;

update public.focus_sessions
set
  actual_minutes = coalesce(actual_minutes, greatest(0, round(duration_seconds / 60.0)::integer)),
  completed = coalesce(completed, not interrupted),
  interruption_count = coalesce(interruption_count, case when interrupted then 1 else 0 end)
where
  actual_minutes is null
  or completed is null
  or interruption_count is null;

alter table public.focus_sessions
drop constraint if exists focus_sessions_duration_seconds_check;

alter table public.focus_sessions
add constraint focus_sessions_duration_seconds_check
check (duration_seconds >= 0);

alter table public.focus_sessions
drop constraint if exists focus_sessions_planned_minutes_check;

alter table public.focus_sessions
add constraint focus_sessions_planned_minutes_check
check (planned_minutes is null or planned_minutes > 0);

alter table public.focus_sessions
drop constraint if exists focus_sessions_actual_minutes_check;

alter table public.focus_sessions
add constraint focus_sessions_actual_minutes_check
check (actual_minutes is null or actual_minutes >= 0);

alter table public.focus_sessions
drop constraint if exists focus_sessions_interruption_count_check;

alter table public.focus_sessions
add constraint focus_sessions_interruption_count_check
check (interruption_count >= 0);

create index if not exists focus_sessions_user_started_at_idx
on public.focus_sessions (user_id, started_at desc);

create index if not exists focus_sessions_user_module_idx
on public.focus_sessions (user_id, module_code);

alter table public.profiles enable row level security;
alter table public.tasks enable row level security;
alter table public.focus_sessions enable row level security;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  requested_username text;
  base_username text;
  fallback_username text;
  suffix integer := 0;
begin
  requested_username := nullif(trim(new.raw_user_meta_data->>'username'), '');

  if requested_username is not null then
    insert into public.profiles (id, username)
    values (new.id, requested_username);
    return new;
  end if;

  base_username := nullif(split_part(coalesce(new.email, ''), '@', 1), '');

  if base_username is null then
    base_username := 'user_' || replace(new.id::text, '-', '');
  end if;

  fallback_username := base_username;

  while exists (
    select 1
    from public.profiles
    where username = fallback_username
  ) loop
    suffix := suffix + 1;
    fallback_username := base_username || '_' || suffix::text;
  end loop;

  insert into public.profiles (id, username)
  values (new.id, fallback_username);

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

drop policy if exists "Users can view their own profile" on public.profiles;
create policy "Users can view their own profile"
on public.profiles
for select
using (auth.uid() = id);

drop policy if exists "Users can update their own profile" on public.profiles;
create policy "Users can update their own profile"
on public.profiles
for update
using (auth.uid() = id)
with check (auth.uid() = id);

drop policy if exists "Users can view their own tasks" on public.tasks;
create policy "Users can view their own tasks"
on public.tasks
for select
using (auth.uid() = user_id);

drop policy if exists "Users can create their own tasks" on public.tasks;
create policy "Users can create their own tasks"
on public.tasks
for insert
with check (auth.uid() = user_id);

drop policy if exists "Users can update their own tasks" on public.tasks;
create policy "Users can update their own tasks"
on public.tasks
for update
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

drop policy if exists "Users can delete their own tasks" on public.tasks;
create policy "Users can delete their own tasks"
on public.tasks
for delete
using (auth.uid() = user_id);

drop policy if exists "Users can view their own focus sessions" on public.focus_sessions;
create policy "Users can view their own focus sessions"
on public.focus_sessions
for select
using (auth.uid() = user_id);

drop policy if exists "Users can create their own focus sessions" on public.focus_sessions;
create policy "Users can create their own focus sessions"
on public.focus_sessions
for insert
with check (
  auth.uid() = user_id
  and (
    task_id is null
    or exists (
      select 1
      from public.tasks
      where tasks.id = focus_sessions.task_id
        and tasks.user_id = auth.uid()
    )
  )
);
