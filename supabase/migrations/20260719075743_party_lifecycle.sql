-- Replace the retired archive lifecycle with explicit leave and delete actions.
-- Existing archived parties are reactivated so their owners can keep or delete
-- them deliberately from the redesigned Focus > Party Raid experience.

update public.raid_groups
set archived_at = null,
    invite_code_enabled = true
where archived_at is not null;

drop function if exists public.archive_raid_group(uuid);

create or replace function public.leave_raid_group(target_group_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_user_id uuid := auth.uid();
  current_owner_id uuid;
  next_owner_id uuid;
begin
  if current_user_id is null then
    raise exception 'Authentication required.' using errcode = 'P0001';
  end if;

  select owner_id
  into current_owner_id
  from public.raid_groups
  where id = target_group_id
  for update;

  if current_owner_id is null then
    raise exception 'Party not found.' using errcode = 'P0001';
  end if;

  if not exists (
    select 1
    from public.raid_group_members
    where raid_group_id = target_group_id
      and user_id = current_user_id
  ) then
    raise exception 'Party membership not found.' using errcode = 'P0001';
  end if;

  if current_owner_id = current_user_id then
    select user_id
    into next_owner_id
    from public.raid_group_members
    where raid_group_id = target_group_id
      and user_id <> current_user_id
    order by joined_at, id
    limit 1;

    if next_owner_id is null then
      delete from public.raid_groups where id = target_group_id;
      return;
    end if;

    update public.raid_group_members
    set role = 'member'
    where raid_group_id = target_group_id
      and user_id = current_user_id;

    update public.raid_group_members
    set role = 'owner'
    where raid_group_id = target_group_id
      and user_id = next_owner_id;

    update public.raid_groups
    set owner_id = next_owner_id
    where id = target_group_id;
  end if;

  delete from public.raid_group_members
  where raid_group_id = target_group_id
    and user_id = current_user_id;
end;
$$;

create or replace function public.delete_raid_group(target_group_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_user_id uuid := auth.uid();
  current_owner_id uuid;
begin
  if current_user_id is null then
    raise exception 'Authentication required.' using errcode = 'P0001';
  end if;

  select owner_id
  into current_owner_id
  from public.raid_groups
  where id = target_group_id
  for update;

  if current_owner_id is null then
    raise exception 'Party not found.' using errcode = 'P0001';
  end if;

  if current_owner_id <> current_user_id then
    raise exception 'Only the party owner can delete the party.' using errcode = 'P0001';
  end if;

  delete from public.raid_groups where id = target_group_id;
end;
$$;

revoke all on function public.leave_raid_group(uuid) from public, anon;
revoke all on function public.delete_raid_group(uuid) from public, anon;
grant execute on function public.leave_raid_group(uuid) to authenticated;
grant execute on function public.delete_raid_group(uuid) to authenticated;
