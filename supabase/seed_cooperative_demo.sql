-- Development-only seed for cooperative raid UI testing.
-- First register these accounts through the app so auth.users and profiles exist:
--   demo_alpha, demo_beta, demo_gamma
-- Then run this script in a non-production project. It never creates credentials.

do $$
declare
  alpha_id uuid;
  beta_id uuid;
  gamma_id uuid;
  request_id uuid;
  group_id uuid;
  active_raid_id uuid;
  completed_raid_id uuid;
  focus_alpha uuid := gen_random_uuid();
  focus_beta uuid := gen_random_uuid();
  focus_gamma uuid := gen_random_uuid();
  history_focus_alpha uuid := gen_random_uuid();
  history_focus_beta uuid := gen_random_uuid();
begin
  select id into alpha_id from public.profiles where username = 'demo_alpha';
  select id into beta_id from public.profiles where username = 'demo_beta';
  select id into gamma_id from public.profiles where username = 'demo_gamma';
  if alpha_id is null or beta_id is null or gamma_id is null then
    raise exception 'Register demo_alpha, demo_beta, and demo_gamma through the app before running this seed.';
  end if;

  insert into public.friend_requests (sender_id, receiver_id, status, responded_at)
  values (alpha_id, beta_id, 'accepted', now()) returning id into request_id;
  insert into public.friendships (user_id_low, user_id_high, created_from_request_id)
  values (least(alpha_id, beta_id), greatest(alpha_id, beta_id), request_id)
  on conflict (user_id_low, user_id_high) do nothing;

  insert into public.friend_requests (sender_id, receiver_id, status)
  values (beta_id, gamma_id, 'pending')
  on conflict do nothing;

  insert into public.friend_requests (sender_id, receiver_id, status, responded_at)
  values (alpha_id, gamma_id, 'accepted', now()) returning id into request_id;
  insert into public.friendships (user_id_low, user_id_high, created_from_request_id)
  values (least(alpha_id, gamma_id), greatest(alpha_id, gamma_id), request_id)
  on conflict (user_id_low, user_id_high) do nothing;

  insert into public.raid_groups (name, owner_id, invite_code)
  values ('Demo Study Party', alpha_id, public.generate_raid_group_invite_code())
  returning id into group_id;
  insert into public.raid_group_members (raid_group_id, user_id, role)
  values (group_id, alpha_id, 'owner'), (group_id, beta_id, 'member'), (group_id, gamma_id, 'member');

  insert into public.group_raids (raid_group_id, boss_type, boss_name, max_hp, current_hp, status, created_by, created_at)
  values (group_id, 'party-titan', 'Party Titan', 1200, 558, 'active', alpha_id, now() - interval '4 hours')
  returning id into active_raid_id;

  insert into public.group_raids (
    raid_group_id, boss_type, boss_name, max_hp, current_hp, status, created_by,
    created_at, completed_at, reward_processed_at
  ) values (
    group_id, 'deadline-hydra', 'Deadline Hydra', 1200, 0, 'completed', alpha_id,
    now() - interval '3 days', now() - interval '1 day', now() - interval '1 day'
  ) returning id into completed_raid_id;

  insert into public.focus_sessions (
    id, user_id, planned_minutes, actual_minutes, completed, interruption_count,
    duration_seconds, started_at, ended_at, interrupted, completion_key, intended_group_raid_id
  ) values
    (focus_alpha, alpha_id, 15, 15, true, 0, 900, now() - interval '3 hours 15 minutes', now() - interval '3 hours', false, gen_random_uuid(), active_raid_id),
    (focus_beta, beta_id, 25, 25, true, 0, 1500, now() - interval '2 hours 25 minutes', now() - interval '2 hours', false, gen_random_uuid(), active_raid_id),
    (focus_gamma, gamma_id, 15, 15, true, 1, 900, now() - interval '1 hour 15 minutes', now() - interval '1 hour', true, gen_random_uuid(), active_raid_id),
    (history_focus_alpha, alpha_id, 45, 45, true, 0, 2700, now() - interval '2 days 45 minutes', now() - interval '2 days', false, gen_random_uuid(), completed_raid_id),
    (history_focus_beta, beta_id, 45, 45, true, 0, 2700, now() - interval '2 days 45 minutes', now() - interval '2 days', false, gen_random_uuid(), completed_raid_id);

  insert into public.group_raid_contributions (
    group_raid_id, raid_group_id, user_id, focus_session_id, focused_minutes, damage_dealt, created_at
  ) values
    (active_raid_id, group_id, alpha_id, focus_alpha, 15, 180, now() - interval '3 hours'),
    (active_raid_id, group_id, beta_id, focus_beta, 25, 300, now() - interval '2 hours'),
    (active_raid_id, group_id, gamma_id, focus_gamma, 15, 162, now() - interval '1 hour'),
    (completed_raid_id, group_id, alpha_id, history_focus_alpha, 45, 600, now() - interval '2 days'),
    (completed_raid_id, group_id, beta_id, history_focus_beta, 45, 600, now() - interval '2 days');

  raise notice 'Seeded party %, active raid %, completed raid %.', group_id, active_raid_id, completed_raid_id;
  raise notice 'Seed includes demonstration history; use real app sessions to validate the authoritative RPC flow.';
end $$;
