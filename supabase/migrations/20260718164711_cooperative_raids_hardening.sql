-- Hardening follow-up for projects where cooperative_raids was already applied.
-- Keeps RPC writes authoritative while removing anonymous helper access and
-- covering the new foreign keys used by cleanup and membership queries.

create index if not exists focus_sessions_intended_group_raid_idx
on public.focus_sessions (intended_group_raid_id);

create index if not exists friendships_created_from_request_idx
on public.friendships (created_from_request_id);

create index if not exists raid_groups_owner_idx
on public.raid_groups (owner_id);

create index if not exists raid_group_invitations_invited_by_idx
on public.raid_group_invitations (invited_by);

create index if not exists group_raids_created_by_idx
on public.group_raids (created_by);

create index if not exists group_raid_contributions_group_idx
on public.group_raid_contributions (raid_group_id);

create index if not exists group_raid_reward_events_user_idx
on public.group_raid_reward_events (user_id);

drop policy if exists "Users can view their own profile" on public.profiles;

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

revoke all on function public.is_raid_group_member(uuid, uuid) from public, anon;
revoke all on function public.is_raid_group_owner(uuid, uuid) from public, anon;
revoke all on function public.are_friends(uuid, uuid) from public, anon;
revoke all on function public.can_view_social_profile(uuid) from public, anon;
revoke all on function public.handle_new_user() from public, anon, authenticated;

grant execute on function public.is_raid_group_member(uuid, uuid) to authenticated;
grant execute on function public.is_raid_group_owner(uuid, uuid) to authenticated;
grant execute on function public.are_friends(uuid, uuid) to authenticated;
grant execute on function public.can_view_social_profile(uuid) to authenticated;
