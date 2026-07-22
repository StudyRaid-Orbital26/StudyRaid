-- Party damage is based on verified focused time, even when a user ends the
-- selected timer early. The focus attempt must still be ended, last at least
-- one minute, belong to the caller, and be tied to the selected active raid.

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
  if focus_row.ended_at is null or focus_row.duration_seconds < 60 then
    raise exception 'Only an ended focus session of at least one minute can contribute.' using errcode = 'P0001';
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
