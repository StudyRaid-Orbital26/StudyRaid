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

create table if not exists public.raid_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  task_id uuid references public.tasks(id) on delete set null,
  module_code text,
  task_title text not null,
  duration_minutes integer not null,
  focused_seconds integer not null,
  interruptions integer not null default 0,
  damage_dealt integer not null,
  boss_name text not null,
  boss_max_hp integer not null,
  boss_remaining_hp integer not null,
  boss_defeated boolean not null default false,
  xp_gained integer not null default 0,
  combo_multiplier numeric not null default 1,
  created_at timestamptz not null default now()
);

alter table public.raid_sessions
add column if not exists task_id uuid references public.tasks(id) on delete set null;

alter table public.raid_sessions
add column if not exists module_code text;

alter table public.raid_sessions
add column if not exists task_title text;

alter table public.raid_sessions
add column if not exists duration_minutes integer;

alter table public.raid_sessions
add column if not exists focused_seconds integer;

alter table public.raid_sessions
add column if not exists interruptions integer not null default 0;

alter table public.raid_sessions
add column if not exists damage_dealt integer;

alter table public.raid_sessions
add column if not exists boss_name text;

alter table public.raid_sessions
add column if not exists boss_max_hp integer;

alter table public.raid_sessions
add column if not exists boss_remaining_hp integer;

alter table public.raid_sessions
add column if not exists boss_defeated boolean not null default false;

alter table public.raid_sessions
add column if not exists xp_gained integer not null default 0;

alter table public.raid_sessions
add column if not exists combo_multiplier numeric not null default 1;

update public.raid_sessions
set
  task_title = coalesce(nullif(trim(task_title), ''), 'Free study raid'),
  duration_minutes = coalesce(duration_minutes, greatest(1, round(focused_seconds / 60.0)::integer), 1),
  focused_seconds = coalesce(focused_seconds, 0),
  interruptions = coalesce(interruptions, 0),
  damage_dealt = coalesce(damage_dealt, 0),
  boss_name = coalesce(nullif(trim(boss_name), ''), 'Focus Phantom'),
  boss_max_hp = coalesce(boss_max_hp, 1),
  boss_remaining_hp = coalesce(boss_remaining_hp, 0),
  boss_defeated = coalesce(boss_defeated, false),
  xp_gained = coalesce(xp_gained, 0),
  combo_multiplier = coalesce(combo_multiplier, 1)
where
  task_title is null
  or nullif(trim(task_title), '') is null
  or duration_minutes is null
  or focused_seconds is null
  or interruptions is null
  or damage_dealt is null
  or boss_name is null
  or nullif(trim(boss_name), '') is null
  or boss_max_hp is null
  or boss_remaining_hp is null
  or boss_defeated is null
  or xp_gained is null
  or combo_multiplier is null;

alter table public.raid_sessions
alter column task_title set not null,
alter column duration_minutes set not null,
alter column focused_seconds set not null,
alter column damage_dealt set not null,
alter column boss_name set not null,
alter column boss_max_hp set not null,
alter column boss_remaining_hp set not null;

alter table public.raid_sessions
drop constraint if exists raid_sessions_duration_minutes_check;

alter table public.raid_sessions
add constraint raid_sessions_duration_minutes_check
check (duration_minutes > 0);

alter table public.raid_sessions
drop constraint if exists raid_sessions_focused_seconds_check;

alter table public.raid_sessions
add constraint raid_sessions_focused_seconds_check
check (focused_seconds >= 0);

alter table public.raid_sessions
drop constraint if exists raid_sessions_interruptions_check;

alter table public.raid_sessions
add constraint raid_sessions_interruptions_check
check (interruptions >= 0);

alter table public.raid_sessions
drop constraint if exists raid_sessions_damage_dealt_check;

alter table public.raid_sessions
add constraint raid_sessions_damage_dealt_check
check (damage_dealt >= 0);

alter table public.raid_sessions
drop constraint if exists raid_sessions_boss_hp_check;

alter table public.raid_sessions
add constraint raid_sessions_boss_hp_check
check (boss_max_hp > 0 and boss_remaining_hp >= 0);

alter table public.raid_sessions
drop constraint if exists raid_sessions_xp_gained_check;

alter table public.raid_sessions
add constraint raid_sessions_xp_gained_check
check (xp_gained >= 0);

create index if not exists raid_sessions_user_created_at_idx
on public.raid_sessions (user_id, created_at desc);

create index if not exists raid_sessions_user_module_idx
on public.raid_sessions (user_id, module_code);

create table if not exists public.user_progress (
  user_id uuid primary key references auth.users(id) on delete cascade,
  total_xp integer not null default 0,
  level integer not null default 1,
  current_streak integer not null default 0,
  longest_streak integer not null default 0,
  last_study_date date,
  updated_at timestamptz not null default now()
);

alter table public.user_progress
add column if not exists total_xp integer not null default 0;

alter table public.user_progress
add column if not exists level integer not null default 1;

alter table public.user_progress
add column if not exists current_streak integer not null default 0;

alter table public.user_progress
add column if not exists longest_streak integer not null default 0;

alter table public.user_progress
add column if not exists last_study_date date;

alter table public.user_progress
add column if not exists updated_at timestamptz not null default now();

alter table public.user_progress
drop constraint if exists user_progress_non_negative_check;

alter table public.user_progress
add constraint user_progress_non_negative_check
check (total_xp >= 0 and level >= 1 and current_streak >= 0 and longest_streak >= 0);

create table if not exists public.study_insight_reports (
  user_id uuid primary key references auth.users(id) on delete cascade,
  report jsonb not null,
  source_signature text not null,
  generated_at timestamptz not null,
  valid_until timestamptz not null,
  model_provider text not null default 'gemini',
  model_name text,
  prompt_version integer not null default 1,
  updated_at timestamptz not null default now(),
  constraint study_insight_reports_report_object_check
    check (jsonb_typeof(report) = 'object'),
  constraint study_insight_reports_validity_check
    check (valid_until >= generated_at),
  constraint study_insight_reports_provider_check
    check (model_provider in ('gemini', 'none')),
  constraint study_insight_reports_prompt_version_check
    check (prompt_version > 0)
);

alter table public.profiles enable row level security;
alter table public.tasks enable row level security;
alter table public.focus_sessions enable row level security;
alter table public.raid_sessions enable row level security;
alter table public.user_progress enable row level security;
alter table public.study_insight_reports enable row level security;

revoke all on table public.study_insight_reports from anon;
grant select, insert, update on table public.study_insight_reports to authenticated;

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

drop policy if exists "Users can view their own raid sessions" on public.raid_sessions;
create policy "Users can view their own raid sessions"
on public.raid_sessions
for select
using (auth.uid() = user_id);

drop policy if exists "Users can create their own raid sessions" on public.raid_sessions;
create policy "Users can create their own raid sessions"
on public.raid_sessions
for insert
with check (
  auth.uid() = user_id
  and (
    task_id is null
    or exists (
      select 1
      from public.tasks
      where tasks.id = raid_sessions.task_id
        and tasks.user_id = auth.uid()
    )
  )
);

drop policy if exists "Users can view their own progress" on public.user_progress;
create policy "Users can view their own progress"
on public.user_progress
for select
using (auth.uid() = user_id);

drop policy if exists "Users can create their own progress" on public.user_progress;
create policy "Users can create their own progress"
on public.user_progress
for insert
with check (auth.uid() = user_id);

drop policy if exists "Users can update their own progress" on public.user_progress;
create policy "Users can update their own progress"
on public.user_progress
for update
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

drop policy if exists "Users can view their own insight report" on public.study_insight_reports;
create policy "Users can view their own insight report"
on public.study_insight_reports
for select
to authenticated
using ((select auth.uid()) = user_id);

drop policy if exists "Users can create their own insight report" on public.study_insight_reports;
create policy "Users can create their own insight report"
on public.study_insight_reports
for insert
to authenticated
with check ((select auth.uid()) = user_id);

drop policy if exists "Users can update their own insight report" on public.study_insight_reports;
create policy "Users can update their own insight report"
on public.study_insight_reports
for update
to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);
