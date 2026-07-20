-- Local/manual SQL verification for 20260718164249_cooperative_raids.sql.
-- Run only against a disposable Supabase project after the base schema and
-- migration. The transaction is rolled back at the end.

begin;

do $$
begin
  if (select count(*) from pg_constraint
      where conname in (
        'friend_requests_sender_profile_fkey',
        'friend_requests_receiver_profile_fkey',
        'friendships_low_profile_fkey',
        'friendships_high_profile_fkey',
        'raid_groups_owner_profile_fkey',
        'raid_group_members_user_profile_fkey',
        'raid_group_invitations_invited_user_profile_fkey',
        'raid_group_invitations_invited_by_profile_fkey',
        'group_raids_created_by_profile_fkey',
        'group_raid_contributions_user_profile_fkey',
        'group_raid_reward_events_user_profile_fkey'
      )) <> 11 then
    raise exception 'TEST FAILED: cooperative profile relationships are incomplete';
  end if;

  if has_function_privilege('anon', 'public.is_raid_group_member(uuid, uuid)', 'EXECUTE')
    or has_function_privilege('anon', 'public.is_raid_group_owner(uuid, uuid)', 'EXECUTE')
    or has_function_privilege('anon', 'public.are_friends(uuid, uuid)', 'EXECUTE')
    or has_function_privilege('anon', 'public.can_view_social_profile(uuid)', 'EXECUTE')
    or has_function_privilege('anon', 'public.get_friends_progress_leaderboard()', 'EXECUTE')
    or has_function_privilege('anon', 'public.delete_raid_group(uuid)', 'EXECUTE')
    or has_function_privilege('anon', 'public.handle_new_user()', 'EXECUTE') then
    raise exception 'TEST FAILED: anon can execute a SECURITY DEFINER helper';
  end if;

  if not has_function_privilege('authenticated', 'public.send_friend_request(uuid)', 'EXECUTE')
    or not has_function_privilege('authenticated', 'public.contribute_to_group_raid(uuid, uuid)', 'EXECUTE')
    or not has_function_privilege('authenticated', 'public.get_friends_progress_leaderboard()', 'EXECUTE')
    or not has_function_privilege('authenticated', 'public.delete_raid_group(uuid)', 'EXECUTE') then
    raise exception 'TEST FAILED: authenticated RPC grants are missing';
  end if;
end $$;

insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at
) values
  ('00000000-0000-0000-0000-000000000000', '10000000-0000-4000-8000-000000000001', 'authenticated', 'authenticated', 'coop-alpha@example.test', crypt('Test-only-Password1!', gen_salt('bf')), now(), '{}', '{"username":"coop_alpha"}', now(), now()),
  ('00000000-0000-0000-0000-000000000000', '10000000-0000-4000-8000-000000000002', 'authenticated', 'authenticated', 'coop-beta@example.test', crypt('Test-only-Password1!', gen_salt('bf')), now(), '{}', '{"username":"coop_beta"}', now(), now()),
  ('00000000-0000-0000-0000-000000000000', '10000000-0000-4000-8000-000000000003', 'authenticated', 'authenticated', 'coop-gamma@example.test', crypt('Test-only-Password1!', gen_salt('bf')), now(), '{}', '{"username":"coop_gamma"}', now(), now()),
  ('00000000-0000-0000-0000-000000000000', '10000000-0000-4000-8000-000000000004', 'authenticated', 'authenticated', 'coop-outsider@example.test', crypt('Test-only-Password1!', gen_salt('bf')), now(), '{}', '{"username":"coop_outsider"}', now(), now());

select set_config('request.jwt.claim.role', 'authenticated', true);
select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000001', true);

do $$
begin
  begin
    perform public.send_friend_request('10000000-0000-4000-8000-000000000001');
    raise exception 'TEST FAILED: self friend request was accepted';
  exception when sqlstate 'P0001' then
    if sqlerrm not like '%yourself%' then raise; end if;
  end;
end $$;

select public.send_friend_request('10000000-0000-4000-8000-000000000002');

select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000002', true);
do $$
begin
  begin
    perform public.send_friend_request('10000000-0000-4000-8000-000000000001');
    raise exception 'TEST FAILED: reverse pending request was accepted';
  exception when sqlstate 'P0001' then
    if sqlerrm not like '%already pending%' then raise; end if;
  end;
end $$;

select public.respond_to_friend_request(
  (select id from public.friend_requests where status = 'pending' limit 1),
  true
);

do $$
begin
  if (select count(*) from public.friendships
      where user_id_low = '10000000-0000-4000-8000-000000000001'
        and user_id_high = '10000000-0000-4000-8000-000000000002') <> 1 then
    raise exception 'TEST FAILED: accepting did not create exactly one friendship';
  end if;
end $$;

insert into public.user_progress (user_id, total_xp, level, current_streak, longest_streak)
values
  ('10000000-0000-4000-8000-000000000001', 120, 2, 3, 3),
  ('10000000-0000-4000-8000-000000000002', 350, 4, 6, 8),
  ('10000000-0000-4000-8000-000000000003', 9999, 100, 99, 99)
on conflict (user_id) do update
set total_xp = excluded.total_xp,
    level = excluded.level,
    current_streak = excluded.current_streak,
    longest_streak = excluded.longest_streak;

select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000001', true);
do $$
begin
  if (select count(*) from public.get_friends_progress_leaderboard()) <> 2 then
    raise exception 'TEST FAILED: friends progression leaderboard should contain only self and accepted friends';
  end if;
  if exists (
    select 1 from public.get_friends_progress_leaderboard()
    where user_id = '10000000-0000-4000-8000-000000000003'
  ) then
    raise exception 'TEST FAILED: unrelated progression was exposed';
  end if;
  if not exists (
    select 1 from public.get_friends_progress_leaderboard()
    where user_id = '10000000-0000-4000-8000-000000000002'
      and rank = 1 and level = 4 and total_xp = 350
  ) then
    raise exception 'TEST FAILED: accepted friend was not ranked by level and XP';
  end if;
end $$;

select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000001', true);
select public.create_raid_group('Database Test Party');

do $$
declare test_group_id uuid;
begin
  select id into test_group_id from public.raid_groups where name = 'Database Test Party';
  if (select count(*) from public.raid_group_members where raid_group_id = test_group_id and role = 'owner') <> 1 then
    raise exception 'TEST FAILED: party does not have exactly one owner membership';
  end if;
  perform public.invite_friend_to_raid_group(test_group_id, '10000000-0000-4000-8000-000000000002');
end $$;

select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000002', true);
set local role authenticated;
do $$
begin
  if (select count(*) from public.raid_groups where name = 'Database Test Party') <> 1 then
    raise exception 'TEST FAILED: pending invitee cannot read the invited party';
  end if;
end $$;
reset role;

select public.respond_to_raid_group_invitation(
  (select id from public.raid_group_invitations where invited_user_id = auth.uid() and status = 'pending'),
  true
);
update public.raid_group_members
set joined_at = now() - interval '2 hours'
where user_id = '10000000-0000-4000-8000-000000000002';

select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000001', true);
select public.create_group_raid(
  (select id from public.raid_groups where name = 'Database Test Party'),
  'party-titan'
);
update public.group_raids set created_at = now() - interval '1 hour' where status = 'active';

select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000002', true);
insert into public.focus_sessions (
  id, user_id, planned_minutes, actual_minutes, completed, interruption_count,
  duration_seconds, started_at, ended_at, interrupted, completion_key, intended_group_raid_id
) values (
  '20000000-0000-4000-8000-000000000001', auth.uid(), 15, 15, true, 0,
  900, now() - interval '15 minutes', now(), false, '30000000-0000-4000-8000-000000000001',
  (select id from public.group_raids where status = 'active')
);

select public.contribute_to_group_raid(
  (select id from public.group_raids where status = 'active'),
  '20000000-0000-4000-8000-000000000001'
);
select public.contribute_to_group_raid(
  (select id from public.group_raids where status = 'active'),
  '20000000-0000-4000-8000-000000000001'
);

do $$
declare
  test_raid public.group_raids;
begin
  select gr.* into test_raid
  from public.group_raids gr
  join public.raid_groups rg on rg.id = gr.raid_group_id
  where rg.name = 'Database Test Party';
  if (select count(*) from public.group_raid_contributions where focus_session_id = '20000000-0000-4000-8000-000000000001') <> 1 then
    raise exception 'TEST FAILED: retry created duplicate contribution';
  end if;
  if test_raid.current_hp <> test_raid.max_hp - 180 then
    raise exception 'TEST FAILED: expected 180 damage once, got HP %/%', test_raid.current_hp, test_raid.max_hp;
  end if;
  if test_raid.current_hp < 0 then
    raise exception 'TEST FAILED: boss HP became negative';
  end if;
end $$;

-- Ending a party focus attempt early still contributes verified actual time
-- once at least one full minute was saved.
insert into public.focus_sessions (
  id, user_id, planned_minutes, actual_minutes, completed, interruption_count,
  duration_seconds, started_at, ended_at, interrupted, completion_key, intended_group_raid_id
) values (
  '20000000-0000-4000-8000-000000000002', auth.uid(), 15, 5, false, 0,
  300, now() - interval '5 minutes', now(), false, '30000000-0000-4000-8000-000000000002',
  (select gr.id from public.group_raids gr join public.raid_groups rg on rg.id = gr.raid_group_id where rg.name = 'Database Test Party')
);

select public.contribute_to_group_raid(
  (select gr.id from public.group_raids gr join public.raid_groups rg on rg.id = gr.raid_group_id where rg.name = 'Database Test Party'),
  '20000000-0000-4000-8000-000000000002'
);

do $$
declare test_raid public.group_raids;
begin
  select gr.* into test_raid
  from public.group_raids gr
  join public.raid_groups rg on rg.id = gr.raid_group_id
  where rg.name = 'Database Test Party';
  if (select damage_dealt from public.group_raid_contributions where focus_session_id = '20000000-0000-4000-8000-000000000002') <> 60 then
    raise exception 'TEST FAILED: five-minute partial focus did not deal 60 damage';
  end if;
  if test_raid.current_hp <> test_raid.max_hp - 240 then
    raise exception 'TEST FAILED: partial focus damage was not applied exactly once';
  end if;
end $$;

select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000003', true);
do $$
begin
  begin
    perform public.contribute_to_group_raid(
      (select gr.id from public.group_raids gr join public.raid_groups rg on rg.id = gr.raid_group_id where rg.name = 'Database Test Party'),
      '20000000-0000-4000-8000-000000000001'
    );
    raise exception 'TEST FAILED: non-member contribution was accepted';
  exception when sqlstate 'P0001' then
    if sqlerrm not like '%member%' then raise; end if;
  end;
end $$;

select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000002', true);
do $$
begin
  if (select count(*) from public.get_current_raid_leaderboard(
    (select gr.id from public.group_raids gr join public.raid_groups rg on rg.id = gr.raid_group_id where rg.name = 'Database Test Party')
  )) <> 2 then
    raise exception 'TEST FAILED: raid leaderboard should include both party members';
  end if;
end $$;

-- An owner can leave at any time. Ownership moves deterministically to the
-- longest-standing remaining member and the leaving owner is removed.
select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000001', true);
select public.leave_raid_group((select id from public.raid_groups where name = 'Database Test Party'));

do $$
declare test_group_id uuid;
begin
  select id into test_group_id from public.raid_groups where name = 'Database Test Party';
  if (select owner_id from public.raid_groups where id = test_group_id) <> '10000000-0000-4000-8000-000000000002' then
    raise exception 'TEST FAILED: owner leave did not transfer ownership';
  end if;
  if exists (
    select 1 from public.raid_group_members
    where raid_group_id = test_group_id
      and user_id = '10000000-0000-4000-8000-000000000001'
  ) then
    raise exception 'TEST FAILED: leaving owner membership was retained';
  end if;
end $$;

select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000003', true);
do $$
begin
  begin
    perform public.delete_raid_group((select id from public.raid_groups where name = 'Database Test Party'));
    raise exception 'TEST FAILED: non-owner deleted a party';
  exception when sqlstate 'P0001' then
    if sqlerrm not like '%owner%' then raise; end if;
  end;
end $$;

select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000002', true);
select public.delete_raid_group((select id from public.raid_groups where name = 'Database Test Party'));

do $$
begin
  if exists (select 1 from public.raid_groups where name = 'Database Test Party') then
    raise exception 'TEST FAILED: owner delete did not remove the party';
  end if;
end $$;

-- Direct client writes are deliberately unavailable after switching to the
-- authoritative RPC. SET ROLE makes RLS/privilege checks behave like the API.
set local role authenticated;
select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000004', true);
do $$
begin
  if exists (select 1 from public.raid_groups) then
    raise exception 'TEST FAILED: unrelated authenticated user can read a private party';
  end if;
  begin
    update public.user_progress set total_xp = 999999 where user_id = auth.uid();
    raise exception 'TEST FAILED: authenticated client could directly edit XP';
  exception when insufficient_privilege then null;
  end;
end $$;
reset role;

rollback;
