-- Fix the pending-invitation branch of the raid_groups SELECT policy.
-- The unqualified outer `id` was captured by the invitation subquery as
-- invitation.id, so invited non-members could not read the party card.

drop policy if exists "Members can view raid groups" on public.raid_groups;
create policy "Members can view raid groups" on public.raid_groups
for select using (
  public.is_raid_group_member(raid_groups.id, (select auth.uid()))
  or exists (
    select 1 from public.raid_group_invitations invitation
    where invitation.raid_group_id = raid_groups.id
      and invitation.invited_user_id = (select auth.uid())
      and invitation.status = 'pending'
  )
);

notify pgrst, 'reload schema';
