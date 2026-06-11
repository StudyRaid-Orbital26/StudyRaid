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
  module_code text,
  due_at date,
  status text not null default 'pending',
  created_at timestamptz not null default now()
);

create table if not exists public.focus_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  duration_seconds integer not null,
  started_at timestamptz not null,
  ended_at timestamptz,
  interrupted boolean not null default false,
  created_at timestamptz not null default now()
);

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
with check (auth.uid() = user_id);
