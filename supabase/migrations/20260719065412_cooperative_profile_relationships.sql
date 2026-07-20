-- Repair PostgREST profile embeds for cooperative social and raid queries.
-- Cooperative user IDs retain their auth.users foreign keys and also reference
-- profiles so the Data API can discover the intended username relationships.

with referenced_user_ids as (
  select sender_id as user_id from public.friend_requests
  union select receiver_id from public.friend_requests
  union select user_id_low from public.friendships
  union select user_id_high from public.friendships
  union select owner_id from public.raid_groups
  union select user_id from public.raid_group_members
  union select invited_user_id from public.raid_group_invitations
  union select invited_by from public.raid_group_invitations
  union select created_by from public.group_raids
  union select user_id from public.group_raid_contributions
  union select user_id from public.group_raid_reward_events
)
insert into public.profiles (id, username)
select user_id, 'user_' || replace(user_id::text, '-', '')
from referenced_user_ids
where not exists (select 1 from public.profiles profile where profile.id = referenced_user_ids.user_id)
on conflict (id) do nothing;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'friend_requests_sender_profile_fkey' and conrelid = 'public.friend_requests'::regclass) then
    alter table public.friend_requests add constraint friend_requests_sender_profile_fkey foreign key (sender_id) references public.profiles(id) on delete cascade;
  end if;
  if not exists (select 1 from pg_constraint where conname = 'friend_requests_receiver_profile_fkey' and conrelid = 'public.friend_requests'::regclass) then
    alter table public.friend_requests add constraint friend_requests_receiver_profile_fkey foreign key (receiver_id) references public.profiles(id) on delete cascade;
  end if;
  if not exists (select 1 from pg_constraint where conname = 'friendships_low_profile_fkey' and conrelid = 'public.friendships'::regclass) then
    alter table public.friendships add constraint friendships_low_profile_fkey foreign key (user_id_low) references public.profiles(id) on delete cascade;
  end if;
  if not exists (select 1 from pg_constraint where conname = 'friendships_high_profile_fkey' and conrelid = 'public.friendships'::regclass) then
    alter table public.friendships add constraint friendships_high_profile_fkey foreign key (user_id_high) references public.profiles(id) on delete cascade;
  end if;
  if not exists (select 1 from pg_constraint where conname = 'raid_groups_owner_profile_fkey' and conrelid = 'public.raid_groups'::regclass) then
    alter table public.raid_groups add constraint raid_groups_owner_profile_fkey foreign key (owner_id) references public.profiles(id) on delete cascade;
  end if;
  if not exists (select 1 from pg_constraint where conname = 'raid_group_members_user_profile_fkey' and conrelid = 'public.raid_group_members'::regclass) then
    alter table public.raid_group_members add constraint raid_group_members_user_profile_fkey foreign key (user_id) references public.profiles(id) on delete cascade;
  end if;
  if not exists (select 1 from pg_constraint where conname = 'raid_group_invitations_invited_user_profile_fkey' and conrelid = 'public.raid_group_invitations'::regclass) then
    alter table public.raid_group_invitations add constraint raid_group_invitations_invited_user_profile_fkey foreign key (invited_user_id) references public.profiles(id) on delete cascade;
  end if;
  if not exists (select 1 from pg_constraint where conname = 'raid_group_invitations_invited_by_profile_fkey' and conrelid = 'public.raid_group_invitations'::regclass) then
    alter table public.raid_group_invitations add constraint raid_group_invitations_invited_by_profile_fkey foreign key (invited_by) references public.profiles(id) on delete cascade;
  end if;
  if not exists (select 1 from pg_constraint where conname = 'group_raids_created_by_profile_fkey' and conrelid = 'public.group_raids'::regclass) then
    alter table public.group_raids add constraint group_raids_created_by_profile_fkey foreign key (created_by) references public.profiles(id) on delete cascade;
  end if;
  if not exists (select 1 from pg_constraint where conname = 'group_raid_contributions_user_profile_fkey' and conrelid = 'public.group_raid_contributions'::regclass) then
    alter table public.group_raid_contributions add constraint group_raid_contributions_user_profile_fkey foreign key (user_id) references public.profiles(id) on delete cascade;
  end if;
  if not exists (select 1 from pg_constraint where conname = 'group_raid_reward_events_user_profile_fkey' and conrelid = 'public.group_raid_reward_events'::regclass) then
    alter table public.group_raid_reward_events add constraint group_raid_reward_events_user_profile_fkey foreign key (user_id) references public.profiles(id) on delete cascade;
  end if;
end $$;

notify pgrst, 'reload schema';
