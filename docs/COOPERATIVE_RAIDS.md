# Cooperative Raid Groups MVP

## Feature overview

StudyRaid now has a controlled cooperative-raids MVP built around five connected capabilities:

- exact-username friend discovery and two-way friend requests;
- accepted, undirected friendships stored as canonical user pairs;
- private raid parties with invitations, revocable invite codes, ownership, and membership administration;
- shared bosses damaged only by ended StudyRaid focus sessions with at least one verified focused minute;
- current-raid damage rankings and a persistent friends progression leaderboard derived from authoritative records.

Damage is applied when a focus attempt ends. A party attempt may end before its selected timer duration and still contribute its actual whole focused minutes, provided at least 60 seconds were persisted. StudyRaid does not stream authoritative damage every second. Realtime makes committed database changes visible to other connected clients; it does not decide damage, membership, rewards, or boss state.

## Existing architecture and integration

The Expo application continues to use the existing root-level tab state in `App.tsx` without introducing a second navigation framework. Friends remains a top-level tab, while party raids are integrated into Focus. The Focus hub presents Solo Raid and Party Raid as the two explicit paths. `RaidScreen` remains the only active timer, and its existing AppState interruption handling continues to run for both solo and party-associated sessions.

The selected group raid is stored in AsyncStorage before the focus screen opens. It is tagged with the authenticated user ID so another account on the same device cannot inherit the association. Authoritative completion also writes the selection to `focus_sessions.intended_group_raid_id`; the contribution RPC rejects a session intended for another raid or created before the raid/membership. After the session is persisted, the returned focus-session ID is submitted to the group contribution RPC. A retry record is stored before the RPC call and removed only after an idempotent success or a permanent validation failure.

The repository previously coordinated focus, solo-raid, and progression writes from the client. The cooperative migration introduces `complete_solo_raid`, which makes the database authoritative for solo damage, XP, level, and streak updates as well. Direct authenticated writes to `focus_sessions`, `raid_sessions`, and `user_progress` are revoked after the migration.

There were no pre-existing XP-history or achievement tables in the inspected repository. Cooperative completion rewards therefore use a new immutable `group_raid_reward_events` table and the existing `user_progress` table rather than inventing a second progression record.

## Authoritative completion flow

```text
User completes or ends the existing focus timer
        ↓
Client calls complete_solo_raid with timer evidence and a stable completion key
        ↓
Database calculates solo damage and XP, saves focus/raid evidence, and updates progression
        ↓
Database returns the persisted focus-session ID
        ↓
Client calls contribute_to_group_raid(group raid ID, focus-session ID)
        ↓
Database validates session ownership, end time, minimum duration, party membership, and idempotency
        ↓
Immutable contribution event is inserted
        ↓
Boss HP is reduced atomically and raid completion/rewards are processed once
        ↓
RPC returns authoritative raid, contribution, and progression state
        ↓
Realtime Postgres Changes prompts other connected clients to refetch authoritative state
```

## Database migration

Apply every file in `supabase/migrations/` in timestamp order after the existing `supabase/schema.sql` baseline.

The migration adds:

- `focus_sessions.completion_key`, `intended_group_raid_id`, and a per-user unique partial index for safe solo retries and persisted party intent;
- `raid_sessions.focus_session_id` and a unique partial index linking one solo result to one focus session;
- `friend_requests` with canonical generated pair columns and one pending request per undirected pair;
- `friendships` with ordered UUID pairs and one record per friendship;
- `raid_groups` with an owner and 12-character revocable invite code. The legacy `archived_at` column remains for migration compatibility, but archive behaviour has been removed;
- `raid_group_members` with exactly one owner role per party;
- `raid_group_invitations` with one pending invitation per party/user pair;
- `group_raids` with constrained HP, lifecycle status, version, and one active raid per party;
- `group_raid_contributions` as an immutable event log;
- `group_raid_reward_events` with one completion reward per raid/member.

### Product choices

- A user may join multiple parties. Membership is represented by a normal many-to-many table and no current architecture constraint requires a one-party limit.
- A focus session may contribute to its solo raid and to one group raid. It cannot contribute to two group raids because `group_raid_contributions.focus_session_id` is globally unique.
- Any member may leave at any time. If the owner leaves, ownership transfers to the longest-standing remaining member; a sole owner leaving deletes the empty party.
- Only the current owner may permanently delete a party. Cascading foreign keys remove invitations, memberships, group raids, contributions, and party reward/leaderboard records. Focus-session evidence remains, while its deleted group-raid link becomes null.
- Completed and cancelled party raids remain authoritative database evidence while the party exists, but the simplified party UI does not show a history section.
- Party completion grants 25 XP to every current member, not only the final hitter. `group_raid_reward_events` and `reward_processed_at` make this idempotent.
- Daily progression uses UTC dates in the authoritative solo RPC because the current profile model has no saved IANA timezone. The Friends tab ranks persistent progression by level and total XP rather than resetting weekly.

## Exact formulas

### Group boss HP

```text
max HP = 600 + 300 × max(0, current party member count − 1)
current HP initially equals max HP
```

Boss configuration is selected from a server allow-list. The client supplies a boss type identifier, never final HP.

### Group contribution damage

A focus session is valid for group damage only when it:

- belongs to the authenticated caller;
- has a persisted end timestamp;
- contains at least 60 focused seconds;
- has not contributed to any group raid before.

The selected duration is a target, not a party-damage requirement. For example, ending a 15-minute attempt after five uninterrupted minutes contributes `5 × 12 = 60` damage. An attempt shorter than one minute remains saved as focus history but cannot damage the shared boss.

```text
focused minutes = max(1, floor(duration_seconds / 60))
base damage     = focused minutes × 12

interruption multiplier:
  0 interruptions  → 1.00
  1 interruption   → 0.90
  2 interruptions  → 0.75
  3+ interruptions → 0.60

calculated damage = max(1, floor(base damage × interruption multiplier))
final applied damage = min(calculated damage, boss current HP)
```

The function uses persisted focus-session fields. It does not accept damage, XP, HP, focused minutes, membership, or completion status from the client.

## Conflict and idempotency handling

A client-side read/subtract/write loses damage when two clients read the same old HP and overwrite one another. `contribute_to_group_raid` locks the target raid row, inserts an immutable event, and performs this update inside one database transaction:

```sql
update public.group_raids
set current_hp = greatest(0, current_hp - damage_value),
    version = version + 1
where id = raid_row.id
returning *;
```

The row lock serialises simultaneous contributions to the same raid. Each transaction reads the state committed by the previous transaction. HP is constrained between zero and `max_hp`.

Idempotency is enforced at multiple levels:

- solo completion retries reuse `focus_sessions(user_id, completion_key)`;
- a focus session is globally unique in `group_raid_contributions`;
- only one group raid can be active per party;
- group completion rewards are unique on `(group_raid_id, user_id)`;
- `reward_processed_at` is set once;
- repeated contribution submission returns the existing contribution without applying damage again.

## Security and RLS

Every cooperative table has RLS enabled. Normal authenticated clients receive SELECT only where appropriate; sensitive INSERT, UPDATE, and DELETE privileges are revoked.

- Friend requests are readable only by their sender or receiver.
- Friendships are readable only by either friend.
- Raid groups and member lists are readable only by members; a pending invitee can read the minimum group row needed to evaluate their invitation.
- Party invitations are readable by the invited user or party owner.
- Group raids and contribution history are readable only by party members.
- Reward events are readable only by the rewarded user.
- Social profile visibility is limited to the current user, pending request participants, accepted friends, and shared party members.

Sensitive operations use `security definer`, an empty `search_path`, explicit `auth.uid()` validation, and internal membership/ownership checks. Execute permission is revoked from `public` and `anon` and granted only to `authenticated` for the intended RPC surface.

The Expo application uses only the Supabase publishable key. A service-role credential is not required and must never be bundled in the app.

## RPC summary

### Friends

- `search_profile_by_exact_username` returns only user ID and username.
- `send_friend_request` prevents self, duplicate, reverse-pending, and already-friend requests.
- `respond_to_friend_request` locks the request and creates one canonical friendship on acceptance.
- `cancel_friend_request` allows only the sender to cancel a pending request.
- `remove_friend` deletes only the caller's canonical friendship pair.

### Parties

- `create_raid_group` creates the party, secure invite code, and owner membership atomically.
- `invite_friend_to_raid_group` allows owners to invite accepted friends.
- `respond_to_raid_group_invitation` accepts/rejects once and creates membership idempotently.
- `join_raid_group_by_code` validates an enabled code and creates at most one membership.
- `set_raid_group_invite_code` regenerates or disables a code.
- `leave_raid_group` lets every member leave. Owner departure transfers ownership deterministically, or deletes an otherwise empty party.
- `remove_raid_group_member` is owner-only and cannot remove the owner.
- `transfer_raid_group_ownership` updates ownership and both roles in one transaction.
- `delete_raid_group` locks the party, verifies the authenticated caller is the owner, and permanently deletes the party through constrained cascades.
- `archive_raid_group` is removed by the lifecycle migration; existing archived parties are reactivated for an explicit keep-or-delete decision.

### Raids and ranking

- `create_group_raid` is owner-only and calculates trusted HP from party size.
- `contribute_to_group_raid` performs authoritative, conflict-safe damage and reward processing.
- `get_current_raid_leaderboard` ranks all current party members using contribution events.
- `get_friends_weekly_leaderboard` ranks the user and accepted friends using completed focus sessions.
- `get_friends_progress_leaderboard` returns only the caller and accepted friends, ranked by persistent level and total XP with current streak context.
- `complete_solo_raid` atomically saves the solo completion and progression without accepting client-calculated rewards.

## Friend and party user flows

### Friend flow

1. Open Friends.
2. Enter the exact username.
3. Send a request from the minimal search result.
4. The receiver accepts or rejects it from Incoming Requests.
5. Accepted friends appear in both users' friend lists and the persistent Friends leaderboard.
6. Either user may remove the friendship.

### Party flow

1. Open Focus, choose Party Raid, and create a named party or join by code.
2. The owner invites accepted friends or shares the revocable code.
3. Invitees accept/reject from Pending Invitations.
4. The owner starts a raid when none is active.
5. A member selects “Start Party Focus.”
6. The existing timer runs and persists its result through the authoritative solo RPC.
7. The same saved focus session contributes to the selected group raid once.
8. Connected party screens refetch after Realtime events.
9. Any member may leave. The owner may also permanently delete the party and create another one.

## Realtime and reconnection

The group raid screen initially fetches the raid and contribution history, then creates one channel filtered by group raid ID. It listens for:

- `UPDATE` on `group_raids`;
- `INSERT` on `group_raid_contributions`.

The migration adds only these two tables to `supabase_realtime`. A message triggers a lightweight authoritative refetch rather than complex optimistic reconciliation. The RPC response updates the submitting client independently, so contribution success does not depend on Realtime availability.

Subscriptions are removed on component cleanup, party/raid changes, and sign-out unmounting. Returning from the background refetches the raid. A new subscription refetches when it reaches `SUBSCRIBED`. The UI exposes connecting, connected, reconnecting, and offline states.

## Applying the migration

### Supabase CLI

If the project is linked:

```powershell
supabase db push
```

This repository did not have the Supabase CLI installed during implementation. Install it through the official Supabase workflow before using this command.

### Supabase SQL Editor

1. Confirm the existing `supabase/schema.sql` baseline is already applied.
2. Open `supabase/migrations/20260718164249_cooperative_raids.sql`.
3. Run the complete migration in the SQL Editor.
4. In Database → Replication/Publications, verify `group_raids` and `group_raid_contributions` are in `supabase_realtime`.
5. Restart the app so PostgREST refreshes its function/schema cache.

Do not run the development seed against production.

## Development seed and multi-user testing

1. Register three disposable users with usernames `demo_alpha`, `demo_beta`, and `demo_gamma` through the app.
2. Run `supabase/seed_cooperative_demo.sql` in a development project.
3. Sign in as `demo_alpha` on one physical device.
4. Sign in as `demo_beta` using an emulator, second physical device, or isolated web browser session.
5. Open the same Demo Study Party on both clients.
6. Start a party-associated focus session on one client. Complete it normally, or end it after at least one full minute to test partial-session damage.
7. Confirm the RPC response updates the submitting client and uses only the persisted whole focused minutes.
8. Confirm the other client receives/refetches the new HP and leaderboard without manual refresh.
9. Disable networking, submit once, restore networking, and restart the app. Confirm the stored focus-session ID retries without duplicate damage.

The seed contains three users, two accepted friendships, one pending request, a three-member party, an active raid with three contribution records, and a completed historical raid with two contribution records.

## Testing

Automated client checks:

```powershell
npm run typecheck
npm test
```

Database verification:

1. Use a disposable local/test Supabase database.
2. Apply `supabase/schema.sql` and all cooperative migrations in timestamp order.
3. Run `supabase/tests/cooperative_raids.sql`.
4. Confirm the transaction reaches `rollback` without raising `TEST FAILED`.

The SQL script checks self/reverse friend-request rejection, canonical friendship creation, owner membership, invitation acceptance, contribution idempotency, five-minute partial-session damage, expected damage, non-negative HP, non-member rejection, progression-leaderboard privacy and ranking, raid leaderboard membership, private-party RLS, and blocked direct XP editing.

Two-session concurrency and Realtime delivery still require a live/local Supabase instance. They cannot be truthfully validated by the repository's mocked TypeScript runner.

## Known MVP limitations

- Group damage is applied after a focus attempt ends, not continuously every second. Only persisted whole minutes count.
- Presence indicators are not included and would remain non-authoritative if added.
- Push notifications, party chat, advanced matchmaking, and global rankings are out of scope.
- Friend discovery is exact and case-sensitive because current registration preserves username case.
- The app has no persisted user timezone. Streak dates use UTC.
- The current Expo interface uses root tab state rather than deep-linkable navigation routes.
- The migration has a disposable rollback-only SQL verification script. The partial-session rule was also verified against the linked Supabase project with a five-minute, incomplete timer fixture that dealt 60 damage and reduced HP from 1000 to 940.
- Full anti-cheat for a client-measured timer is impossible: a modified client can falsify elapsed evidence. The database now prevents arbitrary submitted damage/XP values, validates evidence consistency, and makes duplicate rewards impossible, but server-attested focus time would require a larger architecture.
