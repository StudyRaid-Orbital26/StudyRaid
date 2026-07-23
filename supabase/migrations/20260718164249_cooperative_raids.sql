-- StudyRaid cooperative raid groups MVP.
-- Apply after supabase/schema.sql. PostgreSQL remains authoritative for rewards,
-- membership, group damage, raid completion, and leaderboard totals.

create extension if not exists "pgcrypto";

alter table public.focus_sessions
add column if not exists completion_key uuid;

create unique index if not exists focus_sessions_user_completion_key_uidx
on public.focus_sessions (user_id, completion_key)
where completion_key is not null;

alter table public.raid_sessions
add column if not exists focus_session_id uuid references public.focus_sessions(id) on delete set null;

create unique index if not exists raid_sessions_focus_session_uidx
on public.raid_sessions (focus_session_id)
where focus_session_id is not null;

create table if not exists public.friend_requests (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references auth.users(id) on delete cascade,
  receiver_id uuid not null references auth.users(id) on delete cascade,
  status text not null default 'pending',
  pair_user_low uuid generated always as (least(sender_id, receiver_id)) stored,
  pair_user_high uuid generated always as (greatest(sender_id, receiver_id)) stored,
  created_at timestamptz not null default now(),
  responded_at timestamptz,
  constraint friend_requests_distinct_users_check check (sender_id <> receiver_id),
  constraint friend_requests_status_check check (status in ('pending', 'accepted', 'rejected', 'cancelled')),
  constraint friend_requests_sender_profile_fkey foreign key (sender_id) references public.profiles(id) on delete cascade,
  constraint friend_requests_receiver_profile_fkey foreign key (receiver_id) references public.profiles(id) on delete cascade
);

create unique index if not exists friend_requests_one_pending_pair_uidx
on public.friend_requests (pair_user_low, pair_user_high)
where status = 'pending';

create index if not exists friend_requests_sender_idx
on public.friend_requests (sender_id, status, created_at desc);

create index if not exists friend_requests_receiver_idx
on public.friend_requests (receiver_id, status, created_at desc);

create table if not exists public.friendships (
  id uuid primary key default gen_random_uuid(),
  user_id_low uuid not null references auth.users(id) on delete cascade,
  user_id_high uuid not null references auth.users(id) on delete cascade,
  created_from_request_id uuid references public.friend_requests(id) on delete set null,
  created_at timestamptz not null default now(),
  constraint friendships_canonical_pair_check check (user_id_low < user_id_high),
  constraint friendships_pair_unique unique (user_id_low, user_id_high),
  constraint friendships_low_profile_fkey foreign key (user_id_low) references public.profiles(id) on delete cascade,
  constraint friendships_high_profile_fkey foreign key (user_id_high) references public.profiles(id) on delete cascade
);

create index if not exists friendships_low_idx on public.friendships (user_id_low);
create index if not exists friendships_high_idx on public.friendships (user_id_high);
create index if not exists friendships_created_from_request_idx
on public.friendships (created_from_request_id);

create table if not exists public.raid_groups (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  owner_id uuid not null references auth.users(id) on delete restrict,
  invite_code text unique,
  invite_code_enabled boolean not null default true,
  created_at timestamptz not null default now(),
  archived_at timestamptz,
  constraint raid_groups_name_check check (char_length(btrim(name)) between 2 and 60),
  constraint raid_groups_invite_code_check check (invite_code is null or invite_code ~ '^[A-F0-9]{12}$'),
  constraint raid_groups_owner_profile_fkey foreign key (owner_id) references public.profiles(id) on delete cascade
);

create table if not exists public.raid_group_members (
  id uuid primary key default gen_random_uuid(),
  raid_group_id uuid not null references public.raid_groups(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'member',
  joined_at timestamptz not null default now(),
  constraint raid_group_members_role_check check (role in ('owner', 'member')),
  constraint raid_group_members_group_user_unique unique (raid_group_id, user_id),
  constraint raid_group_members_user_profile_fkey foreign key (user_id) references public.profiles(id) on delete cascade
);

create index if not exists raid_groups_owner_idx
on public.raid_groups (owner_id);

create unique index if not exists raid_group_members_one_owner_uidx
on public.raid_group_members (raid_group_id)
where role = 'owner';

create index if not exists raid_group_members_user_idx
on public.raid_group_members (user_id, joined_at desc);

create table if not exists public.raid_group_invitations (
  id uuid primary key default gen_random_uuid(),
  raid_group_id uuid not null references public.raid_groups(id) on delete cascade,
  invited_user_id uuid not null references auth.users(id) on delete cascade,
  invited_by uuid not null references auth.users(id) on delete cascade,
  status text not null default 'pending',
  created_at timestamptz not null default now(),
  responded_at timestamptz,
  constraint raid_group_invitations_status_check check (status in ('pending', 'accepted', 'rejected', 'cancelled')),
  constraint raid_group_invitations_distinct_users_check check (invited_user_id <> invited_by),
  constraint raid_group_invitations_invited_user_profile_fkey foreign key (invited_user_id) references public.profiles(id) on delete cascade,
  constraint raid_group_invitations_invited_by_profile_fkey foreign key (invited_by) references public.profiles(id) on delete cascade
);

create unique index if not exists raid_group_invitations_one_pending_uidx
on public.raid_group_invitations (raid_group_id, invited_user_id)
where status = 'pending';

create index if not exists raid_group_invitations_invited_user_idx
on public.raid_group_invitations (invited_user_id, status, created_at desc);

create index if not exists raid_group_invitations_invited_by_idx
on public.raid_group_invitations (invited_by);

create table if not exists public.group_raids (
  id uuid primary key default gen_random_uuid(),
  raid_group_id uuid not null references public.raid_groups(id) on delete cascade,
  boss_type text not null,
  boss_name text not null,
  max_hp integer not null,
  current_hp integer not null,
  status text not null default 'active',
  version integer not null default 1,
  created_by uuid not null references auth.users(id) on delete restrict,
  reward_metadata jsonb not null default '{"party_completion_xp": 25}'::jsonb,
  created_at timestamptz not null default now(),
  completed_at timestamptz,
  reward_processed_at timestamptz,
  constraint group_raids_status_check check (status in ('active', 'completed', 'cancelled')),
  constraint group_raids_hp_check check (max_hp > 0 and current_hp between 0 and max_hp),
  constraint group_raids_version_check check (version >= 1),
  constraint group_raids_created_by_profile_fkey foreign key (created_by) references public.profiles(id) on delete cascade
);

alter table public.focus_sessions
add column if not exists intended_group_raid_id uuid references public.group_raids(id) on delete set null;

create index if not exists focus_sessions_intended_group_raid_idx
on public.focus_sessions (intended_group_raid_id);

create unique index if not exists group_raids_one_active_per_group_uidx
on public.group_raids (raid_group_id)
where status = 'active';

create index if not exists group_raids_group_created_idx
on public.group_raids (raid_group_id, created_at desc);

create index if not exists group_raids_created_by_idx
on public.group_raids (created_by);

create table if not exists public.group_raid_contributions (
  id uuid primary key default gen_random_uuid(),
  group_raid_id uuid not null references public.group_raids(id) on delete cascade,
  raid_group_id uuid not null references public.raid_groups(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  focus_session_id uuid not null references public.focus_sessions(id) on delete restrict,
  focused_minutes integer not null,
  damage_dealt integer not null,
  created_at timestamptz not null default now(),
  constraint group_raid_contributions_focus_session_unique unique (focus_session_id),
  constraint group_raid_contributions_minutes_check check (focused_minutes >= 1),
  constraint group_raid_contributions_damage_check check (damage_dealt >= 1),
  constraint group_raid_contributions_user_profile_fkey foreign key (user_id) references public.profiles(id) on delete cascade
);

create index if not exists group_raid_contributions_raid_idx
on public.group_raid_contributions (group_raid_id, created_at desc);

create index if not exists group_raid_contributions_user_idx
on public.group_raid_contributions (user_id, created_at desc);

create index if not exists group_raid_contributions_group_idx
on public.group_raid_contributions (raid_group_id);

create table if not exists public.group_raid_reward_events (
  id uuid primary key default gen_random_uuid(),
  group_raid_id uuid not null references public.group_raids(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  xp_awarded integer not null,
  created_at timestamptz not null default now(),
  constraint group_raid_reward_events_xp_check check (xp_awarded >= 0),
  constraint group_raid_reward_events_raid_user_unique unique (group_raid_id, user_id),
  constraint group_raid_reward_events_user_profile_fkey foreign key (user_id) references public.profiles(id) on delete cascade
);

create index if not exists group_raid_reward_events_user_idx
on public.group_raid_reward_events (user_id);

create or replace function public.is_raid_group_member(
  target_group_id uuid,
  target_user_id uuid default auth.uid()
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.raid_group_members member
    where member.raid_group_id = target_group_id
      and member.user_id = target_user_id
  );
$$;

create or replace function public.is_raid_group_owner(
  target_group_id uuid,
  target_user_id uuid default auth.uid()
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.raid_groups raid_group
    join public.raid_group_members member
      on member.raid_group_id = raid_group.id
     and member.user_id = target_user_id
     and member.role = 'owner'
    where raid_group.id = target_group_id
      and raid_group.owner_id = target_user_id
      and raid_group.archived_at is null
  );
$$;

create or replace function public.are_friends(first_user_id uuid, second_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.friendships friendship
    where friendship.user_id_low = least(first_user_id, second_user_id)
      and friendship.user_id_high = greatest(first_user_id, second_user_id)
  );
$$;

create or replace function public.can_view_social_profile(target_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select target_user_id = auth.uid()
    or public.are_friends(target_user_id, auth.uid())
    or exists (
      select 1
      from public.friend_requests request
      where request.status = 'pending'
        and (
          (request.sender_id = auth.uid() and request.receiver_id = target_user_id)
          or (request.receiver_id = auth.uid() and request.sender_id = target_user_id)
        )
    )
    or exists (
      select 1
      from public.raid_group_members mine
      join public.raid_group_members theirs on theirs.raid_group_id = mine.raid_group_id
      join public.raid_groups raid_group on raid_group.id = mine.raid_group_id
      where mine.user_id = auth.uid()
        and theirs.user_id = target_user_id
        and raid_group.archived_at is null
    );
$$;

create or replace function public.generate_raid_group_invite_code()
returns text
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  generated_code text;
begin
  loop
    generated_code := upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 12));
    exit when not exists (
      select 1 from public.raid_groups where invite_code = generated_code
    );
  end loop;
  return generated_code;
end;
$$;

create or replace function public.search_profile_by_exact_username(search_username text)
returns table (user_id uuid, username text)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'Authentication required.' using errcode = 'P0001';
  end if;

  return query
  select profile.id, profile.username
  from public.profiles profile
  where profile.username = btrim(search_username)
    and profile.id <> auth.uid()
  limit 1;
end;
$$;

create or replace function public.send_friend_request(target_user_id uuid)
returns public.friend_requests
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_user_id uuid := auth.uid();
  created_request public.friend_requests;
begin
  if current_user_id is null then
    raise exception 'Authentication required.' using errcode = 'P0001';
  end if;
  if target_user_id is null or not exists (select 1 from public.profiles where id = target_user_id) then
    raise exception 'User not found.' using errcode = 'P0001';
  end if;
  if current_user_id = target_user_id then
    raise exception 'You cannot send a friend request to yourself.' using errcode = 'P0001';
  end if;
  if public.are_friends(current_user_id, target_user_id) then
    raise exception 'You are already friends.' using errcode = 'P0001';
  end if;
  if exists (
    select 1 from public.friend_requests
    where pair_user_low = least(current_user_id, target_user_id)
      and pair_user_high = greatest(current_user_id, target_user_id)
      and status = 'pending'
  ) then
    raise exception 'A friend request is already pending between these users.' using errcode = 'P0001';
  end if;

  begin
    insert into public.friend_requests (sender_id, receiver_id)
    values (current_user_id, target_user_id)
    returning * into created_request;
  exception when unique_violation then
    raise exception 'A friend request is already pending between these users.' using errcode = 'P0001';
  end;

  return created_request;
end;
$$;

create or replace function public.respond_to_friend_request(request_id uuid, accept_request boolean)
returns public.friend_requests
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_user_id uuid := auth.uid();
  request_row public.friend_requests;
begin
  select * into request_row
  from public.friend_requests
  where id = request_id
  for update;

  if request_row.id is null or request_row.receiver_id <> current_user_id then
    raise exception 'Friend request not found.' using errcode = 'P0001';
  end if;
  if request_row.status <> 'pending' then
    raise exception 'This friend request has already been resolved.' using errcode = 'P0001';
  end if;

  if accept_request then
    insert into public.friendships (user_id_low, user_id_high, created_from_request_id)
    values (
      least(request_row.sender_id, request_row.receiver_id),
      greatest(request_row.sender_id, request_row.receiver_id),
      request_row.id
    )
    on conflict (user_id_low, user_id_high) do nothing;
  end if;

  update public.friend_requests
  set status = case when accept_request then 'accepted' else 'rejected' end,
      responded_at = now()
  where id = request_row.id
  returning * into request_row;

  return request_row;
end;
$$;

create or replace function public.cancel_friend_request(request_id uuid)
returns public.friend_requests
language plpgsql
security definer
set search_path = ''
as $$
declare
  request_row public.friend_requests;
begin
  update public.friend_requests
  set status = 'cancelled', responded_at = now()
  where id = request_id
    and sender_id = auth.uid()
    and status = 'pending'
  returning * into request_row;

  if request_row.id is null then
    raise exception 'Pending friend request not found.' using errcode = 'P0001';
  end if;
  return request_row;
end;
$$;

create or replace function public.remove_friend(friend_user_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from public.friendships
  where user_id_low = least(auth.uid(), friend_user_id)
    and user_id_high = greatest(auth.uid(), friend_user_id);

  if not found then
    raise exception 'Friendship not found.' using errcode = 'P0001';
  end if;
end;
$$;

create or replace function public.create_raid_group(group_name text)
returns public.raid_groups
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_user_id uuid := auth.uid();
  created_group public.raid_groups;
begin
  if current_user_id is null then
    raise exception 'Authentication required.' using errcode = 'P0001';
  end if;
  if char_length(btrim(group_name)) not between 2 and 60 then
    raise exception 'Party name must contain between 2 and 60 characters.' using errcode = 'P0001';
  end if;

  insert into public.raid_groups (name, owner_id, invite_code)
  values (btrim(group_name), current_user_id, public.generate_raid_group_invite_code())
  returning * into created_group;

  insert into public.raid_group_members (raid_group_id, user_id, role)
  values (created_group.id, current_user_id, 'owner');

  return created_group;
end;
$$;

create or replace function public.invite_friend_to_raid_group(target_group_id uuid, target_user_id uuid)
returns public.raid_group_invitations
language plpgsql
security definer
set search_path = ''
as $$
declare
  invitation public.raid_group_invitations;
begin
  if not public.is_raid_group_owner(target_group_id, auth.uid()) then
    raise exception 'Only the party owner can invite members.' using errcode = 'P0001';
  end if;
  if not public.are_friends(auth.uid(), target_user_id) then
    raise exception 'Only accepted friends can be invited.' using errcode = 'P0001';
  end if;
  if exists (
    select 1 from public.raid_group_members
    where raid_group_id = target_group_id and user_id = target_user_id
  ) then
    raise exception 'This user is already a party member.' using errcode = 'P0001';
  end if;

  begin
    insert into public.raid_group_invitations (raid_group_id, invited_user_id, invited_by)
    values (target_group_id, target_user_id, auth.uid())
    returning * into invitation;
  exception when unique_violation then
    raise exception 'A pending party invitation already exists.' using errcode = 'P0001';
  end;
  return invitation;
end;
$$;

create or replace function public.respond_to_raid_group_invitation(invitation_id uuid, accept_invitation boolean)
returns public.raid_group_invitations
language plpgsql
security definer
set search_path = ''
as $$
declare
  invitation public.raid_group_invitations;
  group_archived_at timestamptz;
begin
  select * into invitation
  from public.raid_group_invitations
  where id = invitation_id
  for update;

  if invitation.id is null or invitation.invited_user_id <> auth.uid() then
    raise exception 'Party invitation not found.' using errcode = 'P0001';
  end if;
  if invitation.status <> 'pending' then
    raise exception 'This party invitation has already been resolved.' using errcode = 'P0001';
  end if;

  select archived_at into group_archived_at
  from public.raid_groups where id = invitation.raid_group_id;
  if group_archived_at is not null then
    raise exception 'This party is archived.' using errcode = 'P0001';
  end if;

  if accept_invitation then
    insert into public.raid_group_members (raid_group_id, user_id, role)
    values (invitation.raid_group_id, auth.uid(), 'member')
    on conflict (raid_group_id, user_id) do nothing;
  end if;

  update public.raid_group_invitations
  set status = case when accept_invitation then 'accepted' else 'rejected' end,
      responded_at = now()
  where id = invitation.id
  returning * into invitation;

  return invitation;
end;
$$;

create or replace function public.join_raid_group_by_code(join_code text)
returns public.raid_groups
language plpgsql
security definer
set search_path = ''
as $$
declare
  joined_group public.raid_groups;
begin
  select * into joined_group
  from public.raid_groups
  where invite_code = upper(btrim(join_code))
    and invite_code_enabled = true
    and archived_at is null
  for update;

  if joined_group.id is null then
    raise exception 'Invite code is invalid or disabled.' using errcode = 'P0001';
  end if;

  insert into public.raid_group_members (raid_group_id, user_id, role)
  values (joined_group.id, auth.uid(), 'member')
  on conflict (raid_group_id, user_id) do nothing;

  update public.raid_group_invitations
  set status = 'accepted', responded_at = now()
  where raid_group_id = joined_group.id
    and invited_user_id = auth.uid()
    and status = 'pending';

  return joined_group;
end;
$$;

create or replace function public.set_raid_group_invite_code(target_group_id uuid, enable_code boolean)
returns public.raid_groups
language plpgsql
security definer
set search_path = ''
as $$
declare
  updated_group public.raid_groups;
begin
  if not public.is_raid_group_owner(target_group_id, auth.uid()) then
    raise exception 'Only the party owner can manage its invite code.' using errcode = 'P0001';
  end if;

  update public.raid_groups
  set invite_code_enabled = enable_code,
      invite_code = case when enable_code then public.generate_raid_group_invite_code() else invite_code end
  where id = target_group_id and archived_at is null
  returning * into updated_group;

  if updated_group.id is null then
    raise exception 'Active party not found.' using errcode = 'P0001';
  end if;
  return updated_group;
end;
$$;

create or replace function public.leave_raid_group(target_group_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if public.is_raid_group_owner(target_group_id, auth.uid()) then
    raise exception 'Transfer ownership or archive the party before leaving.' using errcode = 'P0001';
  end if;

  delete from public.raid_group_members
  where raid_group_id = target_group_id and user_id = auth.uid();
  if not found then
    raise exception 'Party membership not found.' using errcode = 'P0001';
  end if;
end;
$$;

create or replace function public.remove_raid_group_member(target_group_id uuid, target_user_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_raid_group_owner(target_group_id, auth.uid()) then
    raise exception 'Only the party owner can remove members.' using errcode = 'P0001';
  end if;
  if target_user_id = auth.uid() then
    raise exception 'The owner cannot remove themselves.' using errcode = 'P0001';
  end if;

  delete from public.raid_group_members
  where raid_group_id = target_group_id and user_id = target_user_id and role = 'member';
  if not found then
    raise exception 'Party member not found.' using errcode = 'P0001';
  end if;
end;
$$;

create or replace function public.transfer_raid_group_ownership(target_group_id uuid, target_user_id uuid)
returns public.raid_groups
language plpgsql
security definer
set search_path = ''
as $$
declare
  updated_group public.raid_groups;
begin
  if not public.is_raid_group_owner(target_group_id, auth.uid()) then
    raise exception 'Only the party owner can transfer ownership.' using errcode = 'P0001';
  end if;
  if target_user_id = auth.uid() or not public.is_raid_group_member(target_group_id, target_user_id) then
    raise exception 'Select another current party member.' using errcode = 'P0001';
  end if;

  update public.raid_group_members
  set role = 'member'
  where raid_group_id = target_group_id and user_id = auth.uid();

  update public.raid_group_members
  set role = 'owner'
  where raid_group_id = target_group_id and user_id = target_user_id;

  update public.raid_groups
  set owner_id = target_user_id
  where id = target_group_id
  returning * into updated_group;

  return updated_group;
end;
$$;

create or replace function public.archive_raid_group(target_group_id uuid)
returns public.raid_groups
language plpgsql
security definer
set search_path = ''
as $$
declare
  archived_group public.raid_groups;
begin
  if not public.is_raid_group_owner(target_group_id, auth.uid()) then
    raise exception 'Only the party owner can archive the party.' using errcode = 'P0001';
  end if;

  update public.group_raids
  set status = 'cancelled', version = version + 1
  where raid_group_id = target_group_id and status = 'active';

  update public.raid_group_invitations
  set status = 'cancelled', responded_at = now()
  where raid_group_id = target_group_id and status = 'pending';

  update public.raid_groups
  set archived_at = coalesce(archived_at, now()), invite_code_enabled = false
  where id = target_group_id
  returning * into archived_group;

  return archived_group;
end;
$$;

create or replace function public.create_group_raid(target_group_id uuid, requested_boss_type text default 'party-titan')
returns public.group_raids
language plpgsql
security definer
set search_path = ''
as $$
declare
  member_count integer;
  boss_hp integer;
  boss_name_value text;
  created_raid public.group_raids;
begin
  if not public.is_raid_group_owner(target_group_id, auth.uid()) then
    raise exception 'Only the party owner can start a group raid.' using errcode = 'P0001';
  end if;
  if requested_boss_type not in ('party-titan', 'deadline-hydra', 'focus-colossus') then
    raise exception 'Unsupported group boss type.' using errcode = 'P0001';
  end if;

  perform 1 from public.raid_groups where id = target_group_id and archived_at is null for update;
  if not found then
    raise exception 'Active party not found.' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.group_raids where raid_group_id = target_group_id and status = 'active') then
    raise exception 'This party already has an active raid.' using errcode = 'P0001';
  end if;

  select count(*) into member_count from public.raid_group_members where raid_group_id = target_group_id;
  boss_hp := 600 + greatest(0, member_count - 1) * 300;
  boss_name_value := case requested_boss_type
    when 'deadline-hydra' then 'Deadline Hydra'
    when 'focus-colossus' then 'Focus Colossus'
    else 'Party Titan'
  end;

  insert into public.group_raids (
    raid_group_id, boss_type, boss_name, max_hp, current_hp, created_by
  ) values (
    target_group_id, requested_boss_type, boss_name_value, boss_hp, boss_hp, auth.uid()
  ) returning * into created_raid;

  return created_raid;
exception when unique_violation then
  raise exception 'This party already has an active raid.' using errcode = 'P0001';
end;
$$;

create or replace function public.contribute_to_group_raid(target_group_raid_id uuid, target_focus_session_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_user_id uuid := auth.uid();
  raid_row public.group_raids;
  focus_row public.focus_sessions;
  contribution_row public.group_raid_contributions;
  focused_minutes_value integer;
  penalty_multiplier numeric;
  damage_value integer;
  completed_by_transaction boolean := false;
  completion_xp integer := 25;
  progress_row public.user_progress;
  member_joined_at timestamptz;
begin
  if current_user_id is null then
    raise exception 'Authentication required.' using errcode = 'P0001';
  end if;

  select * into raid_row
  from public.group_raids
  where id = target_group_raid_id
  for update;

  if raid_row.id is null then
    raise exception 'Group raid not found.' using errcode = 'P0001';
  end if;
  select joined_at into member_joined_at
  from public.raid_group_members
  where raid_group_id = raid_row.raid_group_id and user_id = current_user_id;
  if member_joined_at is null then
    raise exception 'You are no longer a member of this party.' using errcode = 'P0001';
  end if;

  select * into focus_row
  from public.focus_sessions
  where id = target_focus_session_id and user_id = current_user_id;

  if focus_row.id is null then
    raise exception 'Focus session not found.' using errcode = 'P0001';
  end if;
  if focus_row.intended_group_raid_id is distinct from target_group_raid_id then
    raise exception 'This focus session was not started for the selected group raid.' using errcode = 'P0001';
  end if;
  if focus_row.started_at < raid_row.created_at or focus_row.started_at < member_joined_at then
    raise exception 'This focus session predates the raid or party membership.' using errcode = 'P0001';
  end if;

  select * into contribution_row
  from public.group_raid_contributions
  where focus_session_id = target_focus_session_id;

  if contribution_row.id is not null then
    if contribution_row.group_raid_id <> target_group_raid_id then
      raise exception 'This focus session already contributed to another group raid.' using errcode = 'P0001';
    end if;
    return jsonb_build_object(
      'raid', to_jsonb(raid_row),
      'contribution', to_jsonb(contribution_row),
      'completed_by_this_contribution', false,
      'already_contributed', true,
      'progress', (select to_jsonb(progress) from public.user_progress progress where progress.user_id = current_user_id)
    );
  end if;

  if raid_row.status <> 'active' then
    raise exception 'This raid is no longer active; the focus session remains saved.' using errcode = 'P0001';
  end if;
  if coalesce(focus_row.completed, false) = false
    or focus_row.ended_at is null
    or focus_row.duration_seconds < 60 then
    raise exception 'Only a valid completed focus session of at least one minute can contribute.' using errcode = 'P0001';
  end if;

  focused_minutes_value := greatest(1, floor(focus_row.duration_seconds / 60.0)::integer);
  penalty_multiplier := case
    when coalesce(focus_row.interruption_count, 0) <= 0 then 1.00
    when focus_row.interruption_count = 1 then 0.90
    when focus_row.interruption_count = 2 then 0.75
    else 0.60
  end;
  damage_value := greatest(1, floor(focused_minutes_value * 12 * penalty_multiplier)::integer);
  damage_value := least(damage_value, raid_row.current_hp);

  begin
    insert into public.group_raid_contributions (
      group_raid_id, raid_group_id, user_id, focus_session_id, focused_minutes, damage_dealt
    ) values (
      raid_row.id, raid_row.raid_group_id, current_user_id, focus_row.id,
      focused_minutes_value, damage_value
    ) returning * into contribution_row;
  exception when unique_violation then
    select * into contribution_row
    from public.group_raid_contributions where focus_session_id = target_focus_session_id;
    if contribution_row.group_raid_id <> target_group_raid_id then
      raise exception 'This focus session already contributed to another group raid.' using errcode = 'P0001';
    end if;
    select * into raid_row from public.group_raids where id = target_group_raid_id;
    return jsonb_build_object(
      'raid', to_jsonb(raid_row),
      'contribution', to_jsonb(contribution_row),
      'completed_by_this_contribution', false,
      'already_contributed', true,
      'progress', (select to_jsonb(progress) from public.user_progress progress where progress.user_id = current_user_id)
    );
  end;

  update public.group_raids
  set current_hp = greatest(0, current_hp - damage_value),
      version = version + 1,
      status = case when current_hp - damage_value <= 0 then 'completed' else status end,
      completed_at = case when current_hp - damage_value <= 0 then coalesce(completed_at, now()) else completed_at end
  where id = raid_row.id
  returning * into raid_row;

  completed_by_transaction := raid_row.status = 'completed';

  if completed_by_transaction and raid_row.reward_processed_at is null then
    completion_xp := greatest(0, coalesce((raid_row.reward_metadata->>'party_completion_xp')::integer, 25));

    with awarded as (
      insert into public.group_raid_reward_events (group_raid_id, user_id, xp_awarded)
      select raid_row.id, member.user_id, completion_xp
      from public.raid_group_members member
      where member.raid_group_id = raid_row.raid_group_id
      on conflict (group_raid_id, user_id) do nothing
      returning user_id, xp_awarded
    )
    insert into public.user_progress (user_id, total_xp, level, current_streak, longest_streak, updated_at)
    select awarded.user_id, awarded.xp_awarded, floor(awarded.xp_awarded / 100.0)::integer + 1, 0, 0, now()
    from awarded
    on conflict (user_id) do update
    set total_xp = public.user_progress.total_xp + excluded.total_xp,
        level = floor((public.user_progress.total_xp + excluded.total_xp) / 100.0)::integer + 1,
        updated_at = now();

    update public.group_raids
    set reward_processed_at = coalesce(reward_processed_at, now())
    where id = raid_row.id
    returning * into raid_row;
  end if;

  select * into progress_row from public.user_progress where user_id = current_user_id;

  return jsonb_build_object(
    'raid', to_jsonb(raid_row),
    'contribution', to_jsonb(contribution_row),
    'completed_by_this_contribution', completed_by_transaction,
    'already_contributed', false,
    'progress', to_jsonb(progress_row)
  );
end;
$$;

create or replace function public.get_current_raid_leaderboard(target_group_raid_id uuid)
returns table (
  rank bigint,
  user_id uuid,
  username text,
  total_damage bigint,
  focused_minutes bigint,
  completed_sessions bigint,
  is_current_user boolean
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  target_group_id uuid;
begin
  select raid_group_id into target_group_id from public.group_raids where id = target_group_raid_id;
  if target_group_id is null or not public.is_raid_group_member(target_group_id, auth.uid()) then
    raise exception 'Group raid not found.' using errcode = 'P0001';
  end if;

  return query
  with totals as (
    select
      member.user_id,
      profile.username,
      coalesce(sum(contribution.damage_dealt), 0)::bigint as total_damage,
      coalesce(sum(contribution.focused_minutes), 0)::bigint as focused_minutes,
      count(contribution.id)::bigint as completed_sessions
    from public.raid_group_members member
    join public.profiles profile on profile.id = member.user_id
    left join public.group_raid_contributions contribution
      on contribution.group_raid_id = target_group_raid_id
     and contribution.user_id = member.user_id
    where member.raid_group_id = target_group_id
    group by member.user_id, profile.username
  )
  select
    dense_rank() over (order by totals.total_damage desc, totals.completed_sessions desc),
    totals.user_id,
    totals.username,
    totals.total_damage,
    totals.focused_minutes,
    totals.completed_sessions,
    totals.user_id = auth.uid()
  from totals
  order by totals.total_damage desc, totals.completed_sessions desc, lower(totals.username), totals.user_id;
end;
$$;

create or replace function public.get_friends_weekly_leaderboard(week_start timestamptz)
returns table (
  rank bigint,
  user_id uuid,
  username text,
  focused_minutes bigint,
  completed_sessions bigint,
  xp_earned bigint,
  is_current_user boolean
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'Authentication required.' using errcode = 'P0001';
  end if;

  return query
  with visible_users as (
    select auth.uid() as user_id
    union
    select case when friendship.user_id_low = auth.uid() then friendship.user_id_high else friendship.user_id_low end
    from public.friendships friendship
    where friendship.user_id_low = auth.uid() or friendship.user_id_high = auth.uid()
  ), session_totals as (
    select
      visible.user_id,
      profile.username,
      coalesce(sum(floor(session.duration_seconds / 60.0)), 0)::bigint as focused_minutes,
      count(session.id)::bigint as completed_sessions
    from visible_users visible
    join public.profiles profile on profile.id = visible.user_id
    left join public.focus_sessions session
      on session.user_id = visible.user_id
     and session.completed = true
     and session.ended_at >= week_start
     and session.ended_at < week_start + interval '7 days'
     and session.duration_seconds >= 60
    group by visible.user_id, profile.username
  ), xp_events as (
    select raid.user_id, raid.xp_gained::bigint as xp_earned, raid.created_at
    from public.raid_sessions raid
    union all
    select reward.user_id, reward.xp_awarded::bigint, reward.created_at
    from public.group_raid_reward_events reward
  ), xp_totals as (
    select event.user_id, coalesce(sum(event.xp_earned), 0)::bigint as xp_earned
    from xp_events event
    where event.created_at >= week_start and event.created_at < week_start + interval '7 days'
    group by event.user_id
  ), totals as (
    select session_totals.*, coalesce(xp_totals.xp_earned, 0)::bigint as xp_earned
    from session_totals left join xp_totals using (user_id)
  )
  select
    dense_rank() over (order by totals.focused_minutes desc, totals.completed_sessions desc),
    totals.user_id,
    totals.username,
    totals.focused_minutes,
    totals.completed_sessions,
    totals.xp_earned,
    totals.user_id = auth.uid()
  from totals
  order by totals.focused_minutes desc, totals.completed_sessions desc, lower(totals.username), totals.user_id;
end;
$$;

-- Authoritative solo completion. The client supplies timer evidence, never final
-- damage, XP, level, streak, or boss HP. completion_key makes retries idempotent.
create or replace function public.complete_solo_raid(
  p_completion_key uuid,
  p_task_id uuid,
  p_duration_minutes integer,
  p_focused_seconds integer,
  p_uninterrupted_seconds integer,
  p_interruptions integer,
  p_started_at timestamptz,
  p_ended_at timestamptz,
  p_intended_group_raid_id uuid default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_user_id uuid := auth.uid();
  existing_focus_id uuid;
  task_row public.tasks;
  focus_row public.focus_sessions;
  raid_row public.raid_sessions;
  progress_row public.user_progress;
  priority_value text := 'free';
  boss_name_value text := 'Focus Phantom';
  hp_multiplier numeric := 1;
  deadline_multiplier numeric := 1;
  priority_xp_bonus integer := 0;
  base_hp integer;
  boss_hp integer;
  combo_multiplier_value numeric := 1;
  damage_value integer;
  remaining_hp integer;
  defeated boolean;
  base_xp integer;
  xp_value integer;
  valid_session boolean;
  study_date date;
  next_streak integer;
begin
  if current_user_id is null then
    raise exception 'Authentication required.' using errcode = 'P0001';
  end if;
  if p_completion_key is null then
    raise exception 'A completion key is required.' using errcode = 'P0001';
  end if;

  select id into existing_focus_id
  from public.focus_sessions
  where user_id = current_user_id and public.focus_sessions.completion_key = p_completion_key;
  if existing_focus_id is not null then
    select * into progress_row from public.user_progress where user_id = current_user_id;
    return jsonb_build_object(
      'focus_session_id', existing_focus_id,
      'progress', to_jsonb(progress_row),
      'already_processed', true
    );
  end if;

  if p_duration_minutes not in (15, 25, 45, 60)
    or p_focused_seconds < 0
    or p_uninterrupted_seconds < 0
    or p_uninterrupted_seconds > p_focused_seconds
    or p_interruptions < 0
    or p_ended_at < p_started_at
    or p_focused_seconds > extract(epoch from (p_ended_at - p_started_at))::integer + 5 then
    raise exception 'Invalid focus-session evidence.' using errcode = 'P0001';
  end if;

  if p_task_id is not null then
    select * into task_row from public.tasks
    where id = p_task_id and user_id = current_user_id;
    if task_row.id is null then
      raise exception 'Task not found.' using errcode = 'P0001';
    end if;
    priority_value := task_row.priority;
    boss_name_value := case priority_value
      when 'low' then 'Slime King'
      when 'medium' then 'Deadline Goblin'
      when 'high' then 'Exam Dragon'
      else 'Assignment Wraith'
    end;
    hp_multiplier := case priority_value when 'low' then 0.9 when 'high' then 1.2 when 'urgent' then 1.3 else 1 end;
    priority_xp_bonus := case priority_value when 'medium' then 5 when 'high' then 12 when 'urgent' then 18 else 0 end;
    deadline_multiplier := case
      when task_row.deadline_at < p_ended_at then 1.2
      when task_row.deadline_at <= p_ended_at + interval '1 day' then 1.2
      when task_row.deadline_at <= p_ended_at + interval '3 days' then 1.1
      else 1
    end;
  end if;

  base_hp := case when p_duration_minutes <= 15 then 150 when p_duration_minutes <= 25 then 300 when p_duration_minutes <= 45 then 550 else 800 end;
  boss_hp := greatest(60, round(base_hp * hp_multiplier * deadline_multiplier)::integer);
  combo_multiplier_value := case
    when p_interruptions > 0 and p_uninterrupted_seconds < 300 then 1
    when p_uninterrupted_seconds >= 1800 then 1.5
    when p_uninterrupted_seconds >= 1200 then 1.4
    when p_uninterrupted_seconds >= 600 then 1.2
    when p_uninterrupted_seconds >= 300 then 1.1
    else 1
  end;
  damage_value := floor((p_focused_seconds / 60.0) * 12 * combo_multiplier_value)::integer;
  damage_value := floor(greatest(0, damage_value) * case when p_interruptions = 1 then 0.9 when p_interruptions = 2 then 0.75 when p_interruptions >= 3 then 0.6 else 1 end)::integer;
  remaining_hp := greatest(0, boss_hp - damage_value);
  defeated := remaining_hp = 0;
  base_xp := case when p_focused_seconds < 60 or damage_value <= 0 then 0 when defeated then p_duration_minutes * 2 + priority_xp_bonus else floor(p_duration_minutes * 0.5)::integer end;
  xp_value := floor(base_xp * case when p_interruptions = 1 then 0.9 when p_interruptions = 2 then 0.75 when p_interruptions >= 3 then 0.6 else 1 end)::integer;
  valid_session := p_focused_seconds >= 60;

  insert into public.focus_sessions (
    user_id, task_id, module_code, planned_minutes, actual_minutes, completed,
    interruption_count, duration_seconds, started_at, ended_at, interrupted, completion_key,
    intended_group_raid_id
  ) values (
    current_user_id, p_task_id, task_row.module_code, p_duration_minutes,
    greatest(0, round(p_focused_seconds / 60.0)::integer), p_focused_seconds >= p_duration_minutes * 60,
    p_interruptions, p_focused_seconds, p_started_at, p_ended_at, p_interruptions > 0, p_completion_key,
    p_intended_group_raid_id
  ) returning * into focus_row;

  insert into public.raid_sessions (
    user_id, focus_session_id, task_id, module_code, task_title, duration_minutes,
    focused_seconds, interruptions, damage_dealt, boss_name, boss_max_hp,
    boss_remaining_hp, boss_defeated, xp_gained, combo_multiplier, created_at
  ) values (
    current_user_id, focus_row.id, p_task_id, task_row.module_code,
    coalesce(task_row.title, 'Free study raid'), p_duration_minutes, p_focused_seconds,
    p_interruptions, damage_value, boss_name_value, boss_hp, remaining_hp, defeated,
    xp_value, combo_multiplier_value, p_ended_at
  ) returning * into raid_row;

  insert into public.user_progress (user_id) values (current_user_id)
  on conflict (user_id) do nothing;
  select * into progress_row from public.user_progress where user_id = current_user_id for update;

  study_date := (p_ended_at at time zone 'UTC')::date;
  next_streak := progress_row.current_streak;
  if valid_session then
    next_streak := case
      when progress_row.last_study_date = study_date then progress_row.current_streak
      when progress_row.last_study_date = study_date - 1 then progress_row.current_streak + 1
      else 1
    end;
  end if;

  update public.user_progress
  set total_xp = progress_row.total_xp + xp_value,
      level = floor((progress_row.total_xp + xp_value) / 100.0)::integer + 1,
      current_streak = next_streak,
      longest_streak = greatest(progress_row.longest_streak, next_streak),
      last_study_date = case when valid_session then study_date else progress_row.last_study_date end,
      updated_at = now()
  where user_id = current_user_id
  returning * into progress_row;

  return jsonb_build_object(
    'focus_session_id', focus_row.id,
    'progress', to_jsonb(progress_row),
    'already_processed', false,
    'authoritative_raid', to_jsonb(raid_row)
  );
exception when unique_violation then
  select id into existing_focus_id
  from public.focus_sessions
  where user_id = current_user_id and public.focus_sessions.completion_key = p_completion_key;
  if existing_focus_id is not null then
    select * into progress_row from public.user_progress where user_id = current_user_id;
    return jsonb_build_object('focus_session_id', existing_focus_id, 'progress', to_jsonb(progress_row), 'already_processed', true);
  end if;
  raise;
end;
$$;

alter table public.friend_requests enable row level security;
alter table public.friendships enable row level security;
alter table public.raid_groups enable row level security;
alter table public.raid_group_members enable row level security;
alter table public.raid_group_invitations enable row level security;
alter table public.group_raids enable row level security;
alter table public.group_raid_contributions enable row level security;
alter table public.group_raid_reward_events enable row level security;

drop policy if exists "Users can view social profiles" on public.profiles;
drop policy if exists "Users can view their own profile" on public.profiles;
create policy "Users can view social profiles" on public.profiles
for select using (public.can_view_social_profile(id));

drop policy if exists "Participants can view friend requests" on public.friend_requests;
create policy "Participants can view friend requests" on public.friend_requests
for select using ((select auth.uid()) = sender_id or (select auth.uid()) = receiver_id);

drop policy if exists "Users can view their friendships" on public.friendships;
create policy "Users can view their friendships" on public.friendships
for select using ((select auth.uid()) = user_id_low or (select auth.uid()) = user_id_high);

drop policy if exists "Members can view raid groups" on public.raid_groups;
create policy "Members can view raid groups" on public.raid_groups
for select using (
  public.is_raid_group_member(id, (select auth.uid()))
  or exists (
    select 1 from public.raid_group_invitations invitation
    where invitation.raid_group_id = raid_groups.id
      and invitation.invited_user_id = (select auth.uid())
      and invitation.status = 'pending'
  )
);

drop policy if exists "Members can view party membership" on public.raid_group_members;
create policy "Members can view party membership" on public.raid_group_members
for select using (public.is_raid_group_member(raid_group_id, (select auth.uid())));

drop policy if exists "Invitees and owners can view party invitations" on public.raid_group_invitations;
create policy "Invitees and owners can view party invitations" on public.raid_group_invitations
for select using (
  invited_user_id = (select auth.uid())
  or public.is_raid_group_owner(raid_group_id, (select auth.uid()))
);

drop policy if exists "Members can view group raids" on public.group_raids;
create policy "Members can view group raids" on public.group_raids
for select using (public.is_raid_group_member(raid_group_id, (select auth.uid())));

drop policy if exists "Members can view group contributions" on public.group_raid_contributions;
create policy "Members can view group contributions" on public.group_raid_contributions
for select using (public.is_raid_group_member(raid_group_id, (select auth.uid())));

drop policy if exists "Users can view their group rewards" on public.group_raid_reward_events;
create policy "Users can view their group rewards" on public.group_raid_reward_events
for select using (user_id = (select auth.uid()));

revoke insert, update, delete on public.friend_requests from anon, authenticated;
revoke insert, update, delete on public.friendships from anon, authenticated;
revoke insert, update, delete on public.raid_groups from anon, authenticated;
revoke insert, update, delete on public.raid_group_members from anon, authenticated;
revoke insert, update, delete on public.raid_group_invitations from anon, authenticated;
revoke insert, update, delete on public.group_raids from anon, authenticated;
revoke insert, update, delete on public.group_raid_contributions from anon, authenticated;
revoke insert, update, delete on public.group_raid_reward_events from anon, authenticated;
revoke insert, update, delete on public.focus_sessions from anon, authenticated;
revoke insert, update, delete on public.raid_sessions from anon, authenticated;
revoke insert, update, delete on public.user_progress from anon, authenticated;

grant select on public.friend_requests, public.friendships, public.raid_groups,
  public.raid_group_members, public.raid_group_invitations, public.group_raids,
  public.group_raid_contributions, public.group_raid_reward_events to authenticated;

revoke all on function public.generate_raid_group_invite_code() from public, anon, authenticated;
revoke all on function public.is_raid_group_member(uuid, uuid) from public, anon;
revoke all on function public.is_raid_group_owner(uuid, uuid) from public, anon;
revoke all on function public.are_friends(uuid, uuid) from public, anon;
revoke all on function public.can_view_social_profile(uuid) from public, anon;
revoke all on function public.handle_new_user() from public, anon, authenticated;
revoke all on function public.search_profile_by_exact_username(text) from public, anon;
revoke all on function public.send_friend_request(uuid) from public, anon;
revoke all on function public.respond_to_friend_request(uuid, boolean) from public, anon;
revoke all on function public.cancel_friend_request(uuid) from public, anon;
revoke all on function public.remove_friend(uuid) from public, anon;
revoke all on function public.create_raid_group(text) from public, anon;
revoke all on function public.invite_friend_to_raid_group(uuid, uuid) from public, anon;
revoke all on function public.respond_to_raid_group_invitation(uuid, boolean) from public, anon;
revoke all on function public.join_raid_group_by_code(text) from public, anon;
revoke all on function public.set_raid_group_invite_code(uuid, boolean) from public, anon;
revoke all on function public.leave_raid_group(uuid) from public, anon;
revoke all on function public.remove_raid_group_member(uuid, uuid) from public, anon;
revoke all on function public.transfer_raid_group_ownership(uuid, uuid) from public, anon;
revoke all on function public.archive_raid_group(uuid) from public, anon;
revoke all on function public.create_group_raid(uuid, text) from public, anon;
revoke all on function public.contribute_to_group_raid(uuid, uuid) from public, anon;
revoke all on function public.get_current_raid_leaderboard(uuid) from public, anon;
revoke all on function public.get_friends_weekly_leaderboard(timestamptz) from public, anon;
revoke all on function public.complete_solo_raid(uuid, uuid, integer, integer, integer, integer, timestamptz, timestamptz, uuid) from public, anon;

grant execute on function public.is_raid_group_member(uuid, uuid) to authenticated;
grant execute on function public.is_raid_group_owner(uuid, uuid) to authenticated;
grant execute on function public.are_friends(uuid, uuid) to authenticated;
grant execute on function public.can_view_social_profile(uuid) to authenticated;
grant execute on function public.search_profile_by_exact_username(text) to authenticated;
grant execute on function public.send_friend_request(uuid) to authenticated;
grant execute on function public.respond_to_friend_request(uuid, boolean) to authenticated;
grant execute on function public.cancel_friend_request(uuid) to authenticated;
grant execute on function public.remove_friend(uuid) to authenticated;
grant execute on function public.create_raid_group(text) to authenticated;
grant execute on function public.invite_friend_to_raid_group(uuid, uuid) to authenticated;
grant execute on function public.respond_to_raid_group_invitation(uuid, boolean) to authenticated;
grant execute on function public.join_raid_group_by_code(text) to authenticated;
grant execute on function public.set_raid_group_invite_code(uuid, boolean) to authenticated;
grant execute on function public.leave_raid_group(uuid) to authenticated;
grant execute on function public.remove_raid_group_member(uuid, uuid) to authenticated;
grant execute on function public.transfer_raid_group_ownership(uuid, uuid) to authenticated;
grant execute on function public.archive_raid_group(uuid) to authenticated;
grant execute on function public.create_group_raid(uuid, text) to authenticated;
grant execute on function public.contribute_to_group_raid(uuid, uuid) to authenticated;
grant execute on function public.get_current_raid_leaderboard(uuid) to authenticated;
grant execute on function public.get_friends_weekly_leaderboard(timestamptz) to authenticated;
grant execute on function public.complete_solo_raid(uuid, uuid, integer, integer, integer, integer, timestamptz, timestamptz, uuid) to authenticated;

-- Postgres Changes is intentionally limited to active cooperative-raid tables.
do $$
begin
  alter publication supabase_realtime add table public.group_raids;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.group_raid_contributions;
exception when duplicate_object then null;
end $$;
