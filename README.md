# StudyRaid Evaluator Instructions

The current prototype has two access paths:

1. A web preview deployed with EAS Hosting for quick browser access.
2. An Android APK built with EAS for the mobile app experience.

## Recommended: Web Preview

Open the deployed web preview:

```text
https://studyraid--preview.expo.app
```

QR code for opening the web preview:

![StudyRaid web preview QR code](docs/assets/studyraid-web-preview-qr.png)

It was deployed with:

```bash
npx expo export --platform web
npx eas-cli deploy
```

Note: the app was designed primarily as a mobile app. The web preview is useful for reviewing authentication, task creation, recommendations, raid flow, and analytics. For mobile-specific lifecycle behavior such as app backgrounding/distraction detection, use the Android APK path below.

## Android Preview Build

Latest Android EAS build page:

```text
https://expo.dev/accounts/allahgek/projects/studyraid/builds/d34e4871-02a6-4251-80c7-50b5123c95e4
```

Temporary EAS APK download:

```text
https://expo.dev/artifacts/eas/873vFhRI1z79ECr2iJ6rTkJzvSKSoxRLQDuOs2ljghs.apk
```

Temporary QR code for downloading the EAS APK:

![StudyRaid Android APK QR code](docs/assets/studyraid-android-apk-qr-d34e4871.png)

Important: EAS build artifacts are temporary, the link to download the apk may not work.

The APK was built from the `System_testing` branch using the `preview` profile, which produces an installable Android APK.

## Option A: Test on an Android Phone

1. Open the EAS build page or scan the QR code above on an Android phone.
2. Download the APK file.
3. If Android warns that the browser cannot install unknown apps, allow installation from that browser temporarily.
4. Open the downloaded APK and install StudyRaid.
5. Launch StudyRaid from the app drawer.

## Option B: Test Without an Android Phone Using Android Studio

Evaluators who do not have an Android device can run the APK in an Android Emulator.

1. Go to the official Android Studio download page:

```text
https://developer.android.com/studio
```

2. Download and install Android Studio for the evaluator's operating system.
3. Open Android Studio.
4. Open Device Manager. In recent Android Studio versions, this is available from the welcome screen under `More Actions`, or from the top menu under `Tools`.
5. Click `Create Virtual Device`.
6. Choose a phone profile such as `Pixel 7`, `Pixel 8`, or another default Pixel device.
7. Choose a recommended Android system image. If Android Studio asks to download it, click `Download`, accept the license, and wait for the image to install.
8. Finish creating the virtual device.
9. Press the play button beside the virtual device to start the emulator.
10. Download the StudyRaid APK on the computer using the direct APK link above.
11. Install the APK into the emulator using one of these methods.

### Method 1: Drag and Drop

1. Drag the downloaded `.apk` file from the computer into the running Android Emulator window.
2. Wait for Android to install the app.
3. Open StudyRaid from the emulator app drawer.

### Method 2: Android Debug Bridge

1. Open a terminal in the folder containing the downloaded APK.
2. Run:

```bash
adb install 873vFhRI1z79ECr2iJ6rTkJzvSKSoxRLQDuOs2ljghs.apk
```

3. If the APK file has a different local filename, replace the command with that filename.
4. Open StudyRaid from the emulator app drawer.

Official Android documentation for emulator setup is available at:

```text
https://developer.android.com/studio/run/managing-avds
```

## Suggested Evaluation Flow

1. Install and open StudyRaid.
2. Sign up or log in.
3. Create three tasks with different module codes, deadlines, estimated durations, and priority levels.
4. Confirm that the dashboard shows the recommended task and ranked task list.
5. Start a raid from the recommended task.
6. Let the timer run briefly.
7. Background the app once, then return to it to trigger distraction detection.
8. Confirm that the session pauses, the combo resets, and an interruption is recorded.
9. Resume the raid and end it manually.
10. Confirm that the result screen shows boss damage, outcome, XP, and progress.
11. Return to the dashboard and open analytics.
12. Confirm that the focus session contributes to study time, module effort, and interruption insights.

## What Evaluators Should Be Able to Verify

- Authentication works against the hosted Supabase backend.
- Tasks can be created and used by the recommendation engine.
- The app ranks tasks using deadline, priority, estimated duration, and completion status.
- Focus sessions can be started from a task.
- Leaving the app during an active focus session is detected as an interruption.
- Raid results are calculated from focused time and interruptions.
- XP, level, streak, and analytics screens update after a saved session.
- Friend requests can be accepted and used to form private raid parties.
- Party Focus contributes authoritative damage to a shared Party Titan after at least one focused minute.
- Shared boss HP, contribution history, and raid rankings refresh for connected party members.
- The Friends leaderboard includes only the signed-in user and accepted friends, ranked by level and total XP.

## 7. Cooperative Raid Groups with Realtime Sync

Cooperative Raid Groups extend StudyRaid from a personal productivity game into a shared study experience. Users can find classmates, become friends, create private raid parties, invite accepted friends, and attack one Party Titan together. Each member contributes damage by completing or ending a genuine StudyRaid focus attempt. The shared boss HP, contribution feed, and raid ranking then update for the other connected party members through Supabase Realtime.

The feature is fully integrated into the existing application flow. Friends remain accessible from the main navigation, while Solo Raid and Party Raid are presented as two clear choices inside the Focus tab. Both modes reuse the same `RaidScreen` timer and distraction-detection engine so cooperative play does not introduce a weaker or separate focus mechanism.

**[Implemented User Stories]**

1. As a student who wants accountability, I want to add friends and form a study raid party, so that we can encourage each other to stay focused. **[Implemented through friend requests, canonical friendships, party invitations, and invite codes]**
2. As a student in a group raid, I want my focus time to damage a shared boss, so that studying with friends feels collaborative. **[Implemented through authoritative focus evidence, atomic contribution processing, and Supabase Realtime]**
3. As a student who wants friendly competition, I want to compare raid damage and long-term progression with friends, so that consistent study is visible and motivating. **[Implemented through the current-raid damage ranking and Friends leaderboard]**

**[User Workflow / Implementation Logic]**

1. The student opens **Friends**, searches for an exact username, and sends a friend request. Email addresses and private profile fields are never returned by the search RPC.
2. The receiver accepts or rejects the request. Acceptance creates one canonical, undirected friendship that both users can see.
3. The student opens **Focus**, chooses **Party Raid**, and creates a named party, joins through a 12-character invite code, or accepts a party invitation.
4. The party owner invites accepted friends and starts a Party Titan raid. The database calculates the boss HP from the current member count instead of trusting a value supplied by the client.
5. Any party member opens the active shared boss and selects **Start Party Focus**. `App.tsx` stores the selected party and raid context before opening `RaidScreen`.
6. The active timer continues to display the Party Titan artwork, shared HP snapshot, **Cooperative Raid** heading, and **Party Focus** tag. The same AppState interruption rules used by Solo Raid remain active.
7. The member either completes the selected timer or ends it early. At least one full focused minute is required for party damage; the full planned duration is not required.
8. StudyRaid first saves the focus and solo-raid evidence through `complete_solo_raid`, then submits the returned focus-session ID to `contribute_to_group_raid`.
9. The database validates the evidence, calculates trusted damage, inserts one immutable contribution event, and reduces the shared boss HP atomically.
10. The submitting client receives the authoritative result immediately. Other connected clients receive a Realtime event and refetch the committed raid, contribution feed, and ranking.
11. The cooperative result screen offers **Back to Party**, which reopens the same party with updated HP, and **Start Another Party Focus**, which preserves the same party context rather than falling back to Solo Raid. If the shared boss remains active, the next focus setup targets it; after a defeat, the owner starts the next boss from the party screen.

**[Friend and Party Membership Logic]**

- Friend discovery is exact-username based and returns only `user_id` and `username`.
- Self-requests, duplicate requests, reverse pending requests, and requests between existing friends are rejected by the database.
- Friendships are stored once using an ordered pair of user IDs, preventing duplicate `A-B` and `B-A` records.
- Party membership is many-to-many, so a user may join more than one party.
- A party can be joined through an owner invitation or an enabled invite code.
- Only the owner can invite friends, regenerate or disable the code, remove a member, transfer ownership, start a boss, or permanently delete the party.
- Any member may leave at any time. If the owner leaves, ownership moves deterministically to the longest-standing remaining member. If the sole owner leaves, the empty party is deleted.
- The earlier archive-party behavior has been removed. Owners now use an explicit permanent delete action, while normal members use Leave Party.

**[Party Lifecycle and Navigation]**

The party interface is integrated into the Focus tab instead of being maintained as a separate top-level feature. The Focus hub uses dungeon-style pixel emblems to distinguish Solo Raid from Party Raid. The party picker has an explicit **Back to Raid Types** control, while the party detail screen contains the current shared boss, member list, invitation controls, invite code, contribution feed, and raid ranking.

`App.tsx` separates the active timer target from the last completed party target. This is important because the persisted timer target must be cleared after an idempotent contribution succeeds, but the result screen still needs the party and raid IDs for correct navigation. Preserving that completed context prevents **Start Another Party Focus** from accidentally opening Solo Raid and allows **Back to Party** to show the newly reduced boss HP.

**[Authoritative Completion Flow]**

```text
User completes or ends Party Focus
        ->
Client calls complete_solo_raid with timer evidence and a stable completion key
        ->
Database saves focus/solo evidence and updates XP, level, and streak
        ->
Database returns the persisted focus_session ID
        ->
Client calls contribute_to_group_raid(group_raid_id, focus_session_id)
        ->
Database validates ownership, party membership, raid intent, time, and idempotency
        ->
Database inserts one contribution and reduces boss HP in the same transaction
        ->
Submitting client receives the authoritative result
        ->
Realtime events prompt other party clients to refetch committed state
```

The client stores a stable completion key and a pending contribution record in AsyncStorage. A temporary network or RPC failure can therefore retry the same saved completion safely. Permanent validation failures, such as an attempt shorter than one minute, remove the unusable retry record and do not display a misleading retry action.

**[Shared Boss Generation Logic]**

The Party Titan configuration is selected from a database allow-list. The owner requests the boss type, but the database calculates the final HP:

```text
max_hp = 600 + 300 x max(0, party_member_count - 1)
current_hp = max_hp when the raid starts
```

Examples:

- 1 member -> 600 HP
- 2 members -> 900 HP
- 3 members -> 1,200 HP
- 4 members -> 1,500 HP

Only one active group raid may exist for a party. This is enforced through a partial unique index rather than a frontend-only check.

**[Group Damage Logic]**

A focus session may damage the shared boss only when it belongs to the authenticated caller, has an end timestamp, contains at least 60 focused seconds, was started after both raid creation and party membership, was explicitly intended for that raid, and has not contributed to another group raid.

```text
focused_minutes = max(1, floor(duration_seconds / 60))
base_damage = focused_minutes x 12

interruption_multiplier:
  0 interruptions  -> 1.00
  1 interruption   -> 0.90
  2 interruptions  -> 0.75
  3+ interruptions -> 0.60

calculated_damage = max(1, floor(base_damage x interruption_multiplier))
applied_damage = min(calculated_damage, boss_current_hp)
```

The selected timer length is a study target, not a party-damage requirement. For example, a student who selects 15 minutes but ends after five uninterrupted focused minutes contributes `5 x 12 = 60` damage. With one interruption, the same evidence contributes `floor(60 x 0.90) = 54` damage. An attempt shorter than one minute is still preserved in focus history but cannot damage the shared boss.

The contribution RPC reads these values from the persisted focus row. The client never submits final damage, focused minutes, boss HP, XP, membership, or completion status as trusted values.

**[Realtime Synchronisation]**

`useGroupRaidRealtime.ts` creates one filtered Supabase channel for the selected raid. It listens for:

- `UPDATE` events on the matching `group_raids` row;
- `INSERT` events in `group_raid_contributions` for the matching raid.

Realtime is used as an invalidation signal, not as the source of authority. When an event arrives, the app refetches the current raid and contribution records from PostgreSQL. This avoids complex client-side merge logic and ensures that every device eventually displays the same committed state. The client that submitted the contribution updates from the RPC response immediately, so its success does not depend on WebSocket delivery.

The hook reports **connecting**, **connected**, **reconnecting**, and **offline** states. It removes the channel during cleanup, refetches after a successful subscription, and refreshes the authoritative state when the app returns to the foreground.

**[Conflict Handling and Idempotency]**

A client-side read-subtract-write sequence would lose damage when two members attack at almost the same time. Both devices could read the same old HP and overwrite one another. StudyRaid prevents this inside `contribute_to_group_raid`:

1. The function locks the target `group_raids` row with `FOR UPDATE`.
2. It validates membership and persisted focus evidence while the transaction is active.
3. It inserts an immutable contribution event.
4. It reduces `current_hp`, increments the raid `version`, and completes the boss when HP reaches zero.
5. The next concurrent transaction reads the newly committed HP rather than the stale value.

Idempotency is enforced at several levels:

- solo retries reuse the unique `(user_id, completion_key)` focus-session record;
- each `focus_session_id` is globally unique in `group_raid_contributions`;
- only one active raid is allowed per party;
- completion rewards are unique on `(group_raid_id, user_id)`;
- `reward_processed_at` prevents the same party reward from being processed twice;
- repeating a successful contribution returns the existing event without subtracting HP again.

**[Rewards and Leaderboards]**

When the shared boss is defeated, every current party member receives 25 completion XP. The immutable `group_raid_reward_events` table records one reward per raid/member, and the existing `user_progress` record is updated rather than creating a separate progression system.

StudyRaid exposes two social rankings:

- **Raid Leaderboard** ranks current party members by total damage, with focused minutes and completed contribution count as supporting evidence.
- **Leaderboards** in the Friends tab ranks the signed-in user and accepted friends by persistent level and total XP, while also displaying the current study streak. Unrelated users are excluded by the RPC.

**[Database Design]**

| Database object | Responsibility |
| --- | --- |
| `friend_requests` | Pending and resolved two-way friend requests with one pending request per undirected pair |
| `friendships` | Canonical accepted friendships stored as ordered user pairs |
| `raid_groups` | Party identity, owner, invite code, and lifecycle record |
| `raid_group_members` | Many-to-many membership with exactly one owner role per party |
| `raid_group_invitations` | Owner invitations with pending, accepted, rejected, and cancelled states |
| `group_raids` | Shared boss HP, status, version, timestamps, creator, and reward metadata |
| `group_raid_contributions` | Immutable focus-to-damage event log with one event per focus session |
| `group_raid_reward_events` | Idempotent party-completion XP awarded once per raid/member |
| `focus_sessions.intended_group_raid_id` | Persisted evidence that a session was started for the selected shared raid |
| `focus_sessions.completion_key` | Stable key used to make focus and solo completion retries idempotent |

The cooperative implementation is applied through timestamped migrations in `supabase/migrations/`, ending with `20260719091004_friends_progress_leaderboard.sql`. The full RPC list, migration instructions, development seed, and two-client test procedure are documented in [`docs/COOPERATIVE_RAIDS.md`](docs/COOPERATIVE_RAIDS.md).

**[Security and Anti-Cheat Considerations]**

Every cooperative table has Row Level Security enabled. Read access is limited to the relevant request participants, accepted friends, party members, invitees, owners, or rewarded users. Sensitive writes are performed through narrowly scoped RPCs instead of granting clients direct permission to edit boss HP, contribution events, XP, or progression.

The privileged RPCs use an empty `search_path`, explicit `auth.uid()` validation, ownership or membership checks, and restricted execute grants. `public` and `anon` cannot call the cooperative mutation surface; only authenticated users can call the intended functions. The Expo application uses the Supabase publishable key and does not contain a service-role credential.

The database prevents arbitrary submitted damage, cross-raid reuse, duplicate contributions, duplicate rewards, non-member attacks, and direct XP editing. However, the timer still runs on the client. A modified client could falsify elapsed-time evidence, so fully server-attested study time would require a larger heartbeat or trusted-session architecture. The current design treats this honestly as an MVP anti-cheat boundary rather than claiming perfect prevention.

**[Engineering Decisions]**

- **Reuse of the existing focus engine:** Party Focus uses `RaidScreen`, AppState interruption handling, focus persistence, and progression rules instead of duplicating timer logic.
- **Database-authoritative mutations:** Membership, boss HP, damage, rewards, and leaderboard scope are decided in PostgreSQL RPCs rather than by React Native state.
- **Event-log contributions:** Immutable contribution rows provide audit evidence, ranking input, and idempotency instead of storing only a mutable damage total.
- **Refetch after Realtime:** Realtime tells clients that committed state changed; PostgreSQL remains the single source of truth.
- **Persisted retry intent:** AsyncStorage preserves the selected raid and pending focus-session contribution across temporary failures or app restarts.
- **Explicit party lifecycle:** Users can leave freely, owners can delete permanently, and ownership transfer is deterministic. Archive behavior was removed to keep the interface understandable.
- **Progressive disclosure in the UI:** Friends are managed in Friends, while party creation, membership, shared bosses, and repeat focus actions remain inside Focus.

**[Validation and Testing Evidence]**

Validation commands:

```bash
npm run typecheck
npm test
```

`npm run typecheck` validates the Expo/React Native TypeScript application. `npm test` compiles the lightweight test project and currently passes **23/23 tests**, covering task ranking, raid formulas, progression, analytics, Study Oracle evidence and safety boundaries, week boundaries, authoritative solo-completion delegation, stable retry keys, migration-error handling, and the plan-to-analytics system loop.

Cooperative database behavior has a separate rollback-only SQL suite in `supabase/tests/cooperative_raids.sql`. It checks friend-request validation, canonical friendship creation, party ownership, invitation acceptance, contribution idempotency, five-minute partial-session damage, non-negative HP, non-member rejection, ownership transfer on leave, owner-only deletion, leaderboard privacy, private-party RLS, and blocked direct XP editing.

A focused live-database fixture verified the partial-session rule: a five-minute ended attempt with a planned duration of 15 minutes and `completed = false` dealt 60 damage, reducing Party Titan from 1,000 HP to 940 before the transaction was rolled back. The Expo web flow was also checked manually to confirm that Party Focus can end through an in-page confirmation and that the result remains labelled as a cooperative raid.

**[Current Limitations / Future Work]**

- Damage is committed when a focus attempt ends, not streamed every second. Realtime distributes committed changes after the database transaction succeeds.
- Presence indicators, party chat, push notifications, advanced matchmaking, and global rankings are outside the current scope.
- Friend discovery is exact and case-sensitive because usernames currently preserve registration case.
- The app uses root-level tab state rather than deep-linkable navigation routes.
- Streak dates use UTC because profiles do not yet store an IANA timezone.
- Two-device Realtime delivery and simultaneous contribution behavior should continue to be rechecked manually against a live or local Supabase instance after schema changes.
- Fully trusted focus duration would require server-attested timer evidence beyond the present mobile MVP.

## 8. AI-Personalised Study Insights with Study Oracle

Study Oracle turns task and focus-session history into concise behavioural observations. It intentionally does not replace the Smart Task and Deadline Planner: the planner remains the only feature that ranks individual tasks and recommends what to work on next. Study Oracle instead explains patterns such as time-of-day focus quality, weekly module balance, workload pressure, interruption behaviour, consistency, and planning accuracy.

Home displays one compact Oracle observation before the existing recommended-task card. The Analytics screen displays the full report below its summary metrics and above the supporting charts. The interface does not use chatbot controls, manual generation buttons, rating buttons, emojis, or a second task recommendation.

The authenticated `generate-study-insights` Supabase Edge Function loads only the caller's RLS-protected rows. A deterministic evidence engine first calculates verified aggregates using two or more relevant records. Only module codes and aggregate facts are sent to Gemini; usernames, emails, and raw task titles are excluded. Gemini selects and explains up to three patterns using a structured JSON response, while server validation blocks unknown evidence references, unsupported quantities, emojis, and task-level recommendations.

Generated reports are cached in `study_insight_reports`. A source signature invalidates the cache when relevant task or focus evidence changes; otherwise the app reuses a valid report for 24 hours. The Home and Analytics views load the cached report immediately and refresh it automatically in the background. If there is not enough evidence, the app shows a collection state without making a Gemini request.

Implementation and deployment instructions are documented in [`docs/STUDY_ORACLE.md`](docs/STUDY_ORACLE.md).

## 6. XP, Level, and Streak Progression

StudyRaid's levelling system turns completed focus activity into persistent game progression. It is not a separate points counter: XP begins with the same timer evidence, interruption count, task priority, deadline pressure, boss difficulty, and raid outcome used by the Focus Session Engine. The resulting progress is stored per authenticated user and surfaced immediately on the raid result screen, on Home, and in Analytics.

The feature has four connected layers:

1. `src/utils/raid.ts` converts raid evidence into an XP reward.
2. `src/utils/progression.ts` converts cumulative XP and study dates into level and streak state.
3. `src/services/raidService.ts` persists the focus record, raid history, and updated progress.
4. `XpBar`, `RaidResultScreen`, `DashboardScreen`, and `AnalyticsScreen` make progress visible to the student.

**[Development History]**

| Date | Commit / Pull Request | Progression Change |
| --- | --- | --- |
| 14 June 2026 | `f2b270d` - `Add gamified solo raid focus flow` | Introduced raid XP calculation, `UserProgress`, level/streak utilities, result-screen feedback, `raid_sessions`, `user_progress`, RLS policies, and the original persistence service. The commit was merged through PR #23 as `92ca13b`. |
| 26 June 2026 | `6fab9c3` - `Refine focus session and distraction tracking flow` | Added the current multi-level test harness and direct unit, integration, and system evidence for XP, levels, streaks, and persistence. |
| 8 July 2026 | `3d0cdb2` - `Add levelling UI` | Added the reusable `XpBar`, loaded `user_progress` into the app shell, placed a compact bar on Home, and added a detailed dark-theme bar to Analytics. This 126-line UI change was merged into `main` through PR #29 as `7e836a2`. |
| 20 July 2026 | `0e4a17b` - `Implement cooperative raids` | On the still-unmerged cooperative feature line, moved solo reward processing into an authenticated, idempotent PostgreSQL RPC, added party-completion XP events, and added friends-only progression rankings. |

This history matters because the July levelling PR primarily made progression visible. The XP, level, streak, schema, and save logic already existed in the merged dungeon-raid feature; the later cooperative work then hardened how those rewards are committed.

**[Implemented User Stories]**

1. As a student who completes focused work, I want my effort to produce XP, so that a real study session creates visible game progress. **[Implemented through raid evidence, XP calculation, and persisted raid history]**
2. As a student who studies repeatedly, I want cumulative XP to increase my level, so that long-term effort is represented beyond a single raid. **[Implemented through `user_progress` and a fixed 100-XP level curve]**
3. As a student building consistency, I want consecutive study days to increase a streak without same-day inflation, so that the app rewards regular habits rather than repeated taps. **[Implemented through current/longest streak and last-study-date logic]**
4. As a student reviewing progress, I want to see my current level and distance to the next level in the main product flow. **[Implemented on the raid result, Home welcome card, and Analytics hero]**

**[End-to-End Progression Workflow]**

1. The student selects a task and a 15, 25, 45, or 60-minute raid target.
2. `RaidScreen` records focused seconds, uninterrupted seconds, AppState interruptions, the start time, and the end time.
3. `buildRaidResult()` calculates damage, boss HP remaining, defeat state, combo multiplier, and XP gained.
4. On the current `main` implementation, `saveRaidCompletion()` inserts the focus evidence, inserts the raid history, reads the user's existing `user_progress`, calculates the next state, and upserts the row.
5. The saved progress is returned to `RaidScreen`. `RaidResultScreen` displays the session's XP, resulting level, and current streak together with the raid outcome.
6. Home reads the user's stored progress and shows a compact level bar beneath the username. Analytics reads progress alongside tasks and focus sessions and shows the level, XP within the current level, and lifetime XP total.
7. On the later cooperative branch, the same client call delegates to `complete_solo_raid`. PostgreSQL validates the timer evidence and calculates XP, level, and streak atomically before returning authoritative progress.

```text
Task + timer evidence
        -> raid damage, boss result, and XP
        -> focus_sessions + raid_sessions
        -> user_progress total XP, level, and streak
        -> result screen + Home XP bar + Analytics XP bar
```

**[XP Reward Logic]**

XP is awarded only when the focus attempt contains at least 60 focused seconds and produces positive damage. A cleared boss earns the selected duration's full reward plus a task-priority bonus. An uncleared boss earns a smaller participation reward.

```text
priority_bonus:
  free study -> 0 XP
  low        -> 0 XP
  medium     -> 5 XP
  high       -> 12 XP
  urgent     -> 18 XP

if focused_seconds < 60 or damage_dealt <= 0:
  xp = 0
else if boss_defeated:
  base_xp = (planned_duration_minutes x 2) + priority_bonus
else:
  base_xp = floor(planned_duration_minutes x 0.5)

interruption_multiplier:
  0 interruptions  -> 1.00
  1 interruption   -> 0.90
  2 interruptions  -> 0.75
  3+ interruptions -> 0.60

xp_gained = floor(base_xp x interruption_multiplier)
```

For example, clearing a 25-minute high-priority raid without an interruption earns `25 x 2 + 12 = 62 XP`. One interruption reduces the same reward to `floor(62 x 0.90) = 55 XP`. If the boss is not defeated, the base participation reward is `floor(25 x 0.5) = 12 XP` before the interruption penalty.

The reward design links progression to focus quality. Longer planned raids can create larger rewards, high-importance tasks receive a modest bonus only when the boss is cleared, and interruptions reduce both combat effectiveness and XP.

**[Level Calculation and XP Bar]**

StudyRaid currently uses a linear, uncapped level curve:

```text
level = floor(max(0, total_xp) / 100) + 1
xp_into_current_level = total_xp mod 100
xp_bar_fill = xp_into_current_level / 100
```

| Total XP | Displayed Level | Progress to Next Level |
| ---: | ---: | ---: |
| 0 | 1 | 0 / 100 XP |
| 99 | 1 | 99 / 100 XP |
| 100 | 2 | 0 / 100 XP |
| 250 | 3 | 50 / 100 XP |

`XpBar` is a reusable presentational component. The Home variant displays the level and bar without extra numbers, keeping the welcome card compact. The Analytics variant enables `showNumbers` and a dark colour treatment, displaying the level, current `x / 100 XP`, and lifetime total XP. The component uses the stored level for its label and calculates only the within-level fill from `totalXp`.

**[Streak Calculation]**

A focus attempt can update the streak after at least one focused minute. The current TypeScript progression logic compares the saved `last_study_date` with the device's current local calendar date:

```text
if last_study_date is today:
  current_streak stays unchanged
else if last_study_date is yesterday:
  current_streak = current_streak + 1
else:
  current_streak = 1

longest_streak = max(previous_longest_streak, current_streak)
```

Multiple valid sessions on one day therefore add XP without artificially increasing the streak. A valid session on the next calendar day extends the streak, while a gap resets the current streak to one without erasing the historical longest streak. Attempts below the validity threshold leave the streak date and counts unchanged.

The unmerged authoritative RPC applies the same state transitions inside PostgreSQL. It currently derives the study date in UTC, while the merged TypeScript utility uses the device's local date; this difference should be reconciled before final deployment for users who study near local midnight.

**[Persistence and Data Protection]**

`user_progress` stores one aggregate row per Supabase Auth user:

| Field | Purpose |
| --- | --- |
| `user_id` | Primary key and foreign key to `auth.users`; enforces one progress row per user. |
| `total_xp` | Lifetime accumulated XP. |
| `level` | Materialised level derived from total XP. |
| `current_streak` | Consecutive valid study days ending at `last_study_date`. |
| `longest_streak` | Highest streak achieved so far. |
| `last_study_date` | Calendar date of the most recent valid focus attempt. |
| `updated_at` | Timestamp of the latest progress mutation. |

The schema rejects negative XP/streak values and levels below one. RLS allows the authenticated user to select, insert, and update only the row whose `user_id` matches `auth.uid()`. The companion `raid_sessions.xp_gained` value preserves the reward attached to each saved raid, giving future audits and progression features historical evidence rather than only a mutable lifetime total.

The merged `main` flow still performs a client-side read-calculate-upsert sequence. This provides ownership isolation through RLS but is not fully authoritative: concurrent saves can race, a retried completion can award XP more than once, and a modified authenticated client can attempt to edit its own progress row. The cooperative branch addresses these weaknesses by revoking direct progress mutations and introducing `complete_solo_raid`, which:

- derives the caller from `auth.uid()`;
- accepts timer evidence but not client-calculated damage, XP, level, or streak;
- validates task ownership and the consistency of timestamps and durations;
- uses a stable `(user_id, completion_key)` record for idempotent retry;
- locks the progress row with `FOR UPDATE` before adding XP;
- inserts focus evidence, raid history, and progress in one transaction;
- returns the saved focus-session ID and authoritative progress to the client.

**[Cooperative Progression Extension]**

The cooperative implementation reuses `user_progress` instead of creating a second social progression system. When a Party Titan is defeated, every current party member receives the configured completion reward, currently 25 XP. `group_raid_reward_events` records one immutable event per `(group_raid_id, user_id)`, while `reward_processed_at` prevents the raid reward batch from being processed twice. Level is recalculated from the new total XP using the same 100-XP curve.

The Friends leaderboard then ranks only the signed-in student and accepted friends using level first and total XP second, with current streak shown as supporting context. Unrelated users are excluded by the authenticated database function. These cooperative additions are implemented on `cooperative_raids` / `feature/personal-ai-insights` but are not yet part of `main`.

**[Validation and Testing Evidence]**

The current `main` validation commands are:

```bash
npm run typecheck
npm test
```

On 23 July 2026, TypeScript validation passed and the current automated suite passed **16/16 tests**. Progression evidence includes:

- `tests/unit/progression.test.ts` checks the 0/99/100/250 XP level boundaries, prevents same-day streak inflation, increments a consecutive-day streak, resets a streak after a gap, and preserves the longest streak.
- `tests/unit/raid.test.ts` checks that uninterrupted focus produces a stronger combo/reward and verifies that fewer than 60 focused seconds earns zero XP.
- `tests/integration/raidService.test.ts` starts from 45 XP and a previous-day streak, saves a 55-XP raid result, and verifies 100 total XP, Level 2, a two-day streak, and writes to focus, raid, and progress storage.
- `tests/system/coreLoop.test.ts` covers task recommendation -> boss generation -> focus damage/XP -> progress persistence -> analytics and confirms that total XP increases across the connected product loop.
- Schema-warning and legacy-focus fallbacks verify that older hosted schemas produce readable guidance instead of silently hiding missing progress persistence.

The cooperative feature branch changes the integration boundary from table mocks to the `complete_solo_raid` RPC and tests RPC delegation, stable retry keys, and migration-error handling. Its rollback-only PostgreSQL suite additionally checks that direct XP editing is blocked and that party rewards cannot be duplicated. These automated checks still do not replace a live RLS, concurrent-completion, or two-device deployment test.

**[Engineering Decisions]**

- **One progression record:** `user_progress` is shared by solo raids, cooperative completion rewards, Home, Analytics, and friends rankings.
- **Pure formulas:** XP, level, and streak rules are isolated from UI code and can be tested without rendering React Native screens.
- **Historical evidence plus aggregate state:** `raid_sessions` records each XP event while `user_progress` gives fast access to the current total.
- **Reusable presentation:** one `XpBar` component supports both compact and detailed visual contexts.
- **Graceful schema evolution:** missing-table errors produce an explicit migration warning, and older focus-session shapes retain a fallback save path.
- **Progressive hardening:** the original MVP used RLS-protected client persistence; the cooperative extension moves rewards into idempotent, row-locked database transactions.

**[Current Limitations / Future Work]**

- Achievements are mentioned in the PRD as stretch/future behavior, but there is currently no achievement catalogue, achievement table, unlock algorithm, badge collection, or achievement UI.
- Levels do not unlock functional rewards, cosmetics, bosses, themes, or abilities. The current reward is the visible level/streak progression itself.
- There is no level-up celebration, milestone notification, progress history graph, level cap, prestige system, or configurable XP curve.
- On the current `main` app shell, Home progress is loaded when the authenticated session loads but is not immediately replaced with the newly saved progress after a raid. The result screen is current, and Analytics refetches when opened or refreshed. The cooperative branch fixes this by updating `userProgress` from the RPC response and reloading it when Home is selected.
- An incomplete raid's participation XP is based on the selected planned duration rather than the actual focused duration. A short valid attempt against a long planned timer can therefore receive a disproportionately large incomplete reward; this formula should be reviewed before production balancing.
- The merged client-side read/upsert flow lacks an idempotency key and atomic lock. The unmerged authoritative RPC resolves this, but it must be merged, migrated, and live-tested before duplicate/concurrent reward protection can be claimed for production.
- The local-date TypeScript streak rule and UTC-date database rule should be unified using a stored user timezone or an explicit product-wide date policy.
- The app does not currently expose longest streak on its main progress bar, even though it is stored and tested.
- Live database tests should verify table grants as well as RLS, especially when provisioning a new Supabase project whose Data API exposure settings may require explicit grants.

## Database Design

StudyRaid uses Supabase PostgreSQL as the authoritative data layer for identity-linked productivity records, raid progression, cooperative state, and cached Study Oracle reports. Supabase Auth provides the root `auth.users` identity. Application tables reference that identity through UUID foreign keys, while Row Level Security (RLS), constraints, indexes, and authenticated database functions enforce rules that must remain valid even when a client is outdated, interrupted, or malicious.

**[Entity Groups and Responsibilities]**

| Entity Group | Table | Responsibility |
| --- | --- | --- |
| Identity | `profiles` | Stores one public-facing username record for each Supabase Auth user. `handle_new_user()` creates the profile after registration. |
| Planning | `tasks` | Stores task title, module, deadline, estimated duration, priority, completion state, reschedule count, and timestamps used by the Smart Task and Deadline Planner. |
| Focus evidence | `focus_sessions` | Stores the task/module link, planned and actual duration, exact interruption count, compatibility fields from the earlier prototype, completion key, and optional intended cooperative raid. |
| Solo raid history | `raid_sessions` | Stores the persisted boss encounter, focused seconds, interruption count, damage, HP outcome, XP, combo multiplier, and the focus-session record that produced it. |
| Progression | `user_progress` | Stores the user's total XP, derived level, current and longest streak, and last study date. |
| AI report cache | `study_insight_reports` | Stores one validated Study Oracle report per user together with its source signature, validity window, Gemini model metadata, prompt version, and update time. |
| Social graph | `friend_requests` | Stores a request lifecycle between two distinct users and a generated canonical user pair for duplicate-pending-request prevention. |
| Social graph | `friendships` | Stores each accepted friendship once as an ordered, undirected pair so `A-B` and `B-A` cannot both exist. |
| Party membership | `raid_groups` | Stores the private party, owner, name, optional 12-character invite code, and lifecycle timestamps. |
| Party membership | `raid_group_members` | Implements the many-to-many user-to-party relationship and records the single owner/member role and join order. |
| Party membership | `raid_group_invitations` | Stores owner-issued invitations and their pending, accepted, rejected, or cancelled state. |
| Cooperative combat | `group_raids` | Stores the party boss, server-calculated HP, active/completed state, optimistic version, creator, reward metadata, and reward-processing marker. |
| Cooperative combat | `group_raid_contributions` | Stores immutable, auditable damage events derived from one ended focus session. The focus-session ID is globally unique to prevent replay against another raid. |
| Cooperative rewards | `group_raid_reward_events` | Stores one XP award per raid/member, providing an idempotent audit trail before `user_progress` is updated. |

**[Relationship and Ownership Model]**

- `auth.users` has one `profiles`, one `user_progress`, and at most one cached `study_insight_reports` row per user.
- A user owns many `tasks`, `focus_sessions`, and `raid_sessions`. Task references use `ON DELETE SET NULL`, preserving historical study evidence if a task is later removed.
- A saved focus session is the evidence boundary between the timer and both raid modes. `raid_sessions.focus_session_id` prevents a solo result from being duplicated, while `group_raid_contributions.focus_session_id` prevents one focus attempt from damaging multiple shared bosses.
- Friendship requests are converted into canonical friendship pairs. Accepted friends may be invited into raid groups, and `raid_group_members` connects each user to any number of private parties.
- A raid group may have many historical group raids but only one active raid. Contributions and reward events belong to a specific group raid and cascade with it if the owning party is permanently deleted.
- The Friends progression leaderboard is calculated through an authenticated RPC. It returns only the signed-in user and accepted friends rather than exposing a global progress table.

**[Integrity, Concurrency, and Idempotency]**

The database contains structural safeguards in addition to frontend validation:

- Check constraints restrict task priority/status, positive planned durations, non-negative interruptions and XP, valid boss HP, valid party roles, invitation states, and Study Oracle cache metadata.
- Unique and partial unique indexes enforce one pending friend request per canonical pair, one owner per party, one pending invitation per party/user, one active boss per party, one solo completion per completion key, one contribution per focus session, and one reward per raid/member.
- The authoritative `complete_solo_raid` RPC receives timer evidence and a stable completion key, then derives raid damage, XP, level, and streak changes inside PostgreSQL. The client does not submit final reward values as trusted facts.
- `contribute_to_group_raid` validates the authenticated user, party membership, intended raid, ended focus evidence, one-minute minimum, raid timing, and idempotency. It locks the target `group_raids` row with `FOR UPDATE` before inserting the contribution and reducing HP, preventing simultaneous devices from overwriting one another's damage.
- Cooperative damage and reward events are append-only evidence. Repeating a successful request returns the existing result instead of applying HP or XP a second time.
- Schema changes use timestamped, additive migrations, defensive `IF NOT EXISTS` statements, data backfills, and explicit constraints so older prototype rows can be upgraded without discarding history.

**[Row Level Security, RPC Security, and Privacy]**

RLS is enabled on every user-owned, social, cooperative, and Study Oracle table. Core policies compare ownership with `auth.uid()`. Social policies expose requests only to their participants and expose party, membership, raid, and contribution rows only to eligible invitees or current party members. The Oracle cache permits an authenticated user to select, insert, and update only the row whose `user_id` matches their verified identity.

Direct client mutation is deliberately narrower for high-risk cooperative data. Insert, update, and delete privileges are revoked from `anon` and `authenticated` for social state, shared combat, rewards, and authoritative progression records. Mutations instead pass through explicitly granted authenticated RPCs. Those `SECURITY DEFINER` functions set an empty search path, fully qualify database objects, derive the caller from `auth.uid()`, and re-check ownership or membership before changing data.

The `generate-study-insights` Edge Function follows the same ownership model. It requires an authenticated JWT, reads tasks, focus sessions, and the cached report through the caller's RLS-scoped Supabase client, computes deterministic evidence, and sends only controlled aggregate facts to Gemini. The `GEMINI_API_KEY` remains a server-side Supabase secret; usernames, email addresses, raw task titles, authentication tokens, and database credentials are not included in the model prompt.

Supabase Realtime publishes committed changes from `group_raids` and `group_raid_contributions`. Realtime is an invalidation channel rather than a second database: clients refetch PostgreSQL after an event, after reconnecting, and after returning to the foreground.

**[Schema Delivery Boundary]**

The core tables, constraints, trigger, and ownership policies are defined in `supabase/schema.sql`. Cooperative raids are applied through the timestamped files in `supabase/migrations/`, followed by `20260720134125_study_oracle_reports.sql` for the Oracle cache. The cooperative and Study Oracle implementation currently exists on `feature/personal-ai-insights`, which contains the `cooperative_raids` commit; these commits are not yet merged into `main`. Applying the migrations, publishing the Realtime tables, deploying the Edge Function, and repeating live RLS checks remain required when that feature branch is integrated into the deployed project.

## Tech Stack

**[Frontend and Mobile Runtime]**

- **Expo SDK 54** provides the cross-platform development runtime, EAS build/export workflow, and web preview path.
- **React 19** and **React Native 0.81** implement the component model and Android, iOS, and web interfaces.
- **React Native Web 0.21** allows the same application shell and feature components to run in the evaluator web preview.
- **TypeScript 5.9** provides compile-time contracts for tasks, focus sessions, raid results, cooperative entities, and Study Oracle reports.
- **React Native AppState** detects when an active, unpaused mobile raid leaves the foreground. StudyRaid treats this lifecycle signal as an interruption proxy, pauses the session, resets the uninterrupted combo window, and records the event.
- Reusable React Native views implement task cards, raid scenes, HP/XP bars, analytics charts, Study Oracle reports, friend/party screens, and leaderboards without requiring a separate charting or navigation framework.

**[Backend, Database, and Realtime]**

- **Supabase Auth** handles registration, login, persisted sessions, JWT identity, and the link from `auth.users` to StudyRaid profiles.
- **Supabase PostgreSQL** stores planning, focus, combat, progression, social, cooperative, reward, and AI-cache records.
- **PostgreSQL RPC functions** provide atomic, authenticated operations for solo completion, friend and party lifecycle changes, shared damage, ownership transfer, deletion, and privacy-scoped leaderboards.
- **Supabase Row Level Security** supplies defence in depth for direct reads and the limited writes that remain available through the Data API.
- **Supabase Realtime Postgres Changes** notifies connected party clients when a group raid or contribution changes; clients then refetch the committed database state.
- **Supabase Edge Functions on Deno** host `generate-study-insights`, keeping Gemini credentials and validation logic outside the Expo bundle.

**[Generative AI and Evidence Validation]**

- **Google Gemini `generateContent` API** converts deterministic StudyRaid evidence into one to three concise, personalised observations.
- `gemini-3.5-flash` is the primary configured model, with `gemini-3.1-flash-lite` attempted after eligible model, quota, network, or transient provider failures. Model availability must be rechecked before deployment because provider catalogues can change.
- A pure TypeScript evidence engine computes focus rhythm, module balance, workload pressure, consistency, focus quality, and planning-accuracy facts before the model call.
- JSON response mode, an 800-token output limit, a 25-second timeout, evidence-ID validation, category alignment, wording restrictions, and server-side cache validation constrain the generated output.

**[Local Persistence and Compatibility]**

- **AsyncStorage 2.2** persists Supabase Auth sessions on mobile and stores cooperative raid targeting, stable completion keys, and pending contribution intent across temporary failures or restarts.
- `react-native-url-polyfill` supplies URL behaviour required by the Supabase JavaScript client in React Native.
- Compatibility logic preserves older `duration_seconds` and `interrupted` focus rows while preferring the newer `actual_minutes` and `interruption_count` fields.

**[Development, Validation, and Delivery]**

- **npm and `package-lock.json`** provide reproducible JavaScript dependency installation.
- **Custom dependency-light TypeScript test runner** executes unit, integration, and system tests without requiring a device for every domain-logic check.
- **EAS Build** produces the Android preview APK, while **EAS Hosting** publishes the exported Expo web preview.
- **Git and GitHub** provide feature branches, fix/documentation branches, pull requests, merge history, and traceable milestone integration.
- Environment variables expose only the Supabase project URL and publishable/legacy anon key to Expo. Privileged keys and `GEMINI_API_KEY` remain outside the client bundle.

## Software Engineering Practices

### 1. Version Control with Git

StudyRaid uses Git as the source-control backbone for implementation, review, and milestone delivery. The repository history shows incremental, feature-oriented development through branches such as `feature/focus-timer`, `feature/smart-task-planner`, `feature/productivity-analytics`, `feature/gamified-dungeon-raid`, `feature/levelling-system`, `cooperative_raids`, and `feature/personal-ai-insights`, together with fix and documentation branches. Pull-request merge commits on `main` preserve the integration history for the planner, analytics, dungeon raid, testing, web preview, and levelling work.

The branch structure creates a review boundary around each subsystem and makes unfinished work visible. At the time of this documentation update, `main` contains the stable single-user flow and levelling UI, while cooperative raids and Study Oracle remain implemented on separate descendant commits. Recording that boundary prevents a pushed feature branch from being mistaken for a merged or deployed feature.

### 2. Modular Architecture and Separation of Concerns

Screens own interaction and local presentation state; components own reusable UI; hooks own lifecycle-bound asynchronous behaviour; utilities contain pure domain rules; services coordinate remote operations; and Supabase functions/migrations own trusted server behaviour.

- `src/utils/taskRanking.ts`, `raid.ts`, `progression.ts`, `analytics.ts`, `week.ts`, and the shared Study Oracle evidence engine keep algorithms independent of React Native rendering.
- `src/services/raidService.ts`, `cooperativeService.ts`, `studyOracleService.ts`, and `groupRaidTargetStorage.ts` isolate network, persistence, retry, and compatibility concerns.
- `useGroupRaidRealtime` owns channel subscription, reconnect state, cleanup, foreground refetching, and database invalidation for one selected raid.
- `useStudyOracle` owns cache loading and automatic background refresh while the Home and Analytics components remain presentational.
- Solo Raid and Party Focus reuse `RaidScreen`, the same AppState interruption rules, and the same focus evidence rather than maintaining two inconsistent timer implementations.

This separation makes pure calculations fast to test, makes persistence failures easier to localise, and allows the database to evolve without embedding SQL-specific behaviour throughout the UI.

### 3. Explicit Types and Deterministic Domain Logic

Shared interfaces under `src/types/` make data contracts visible across screens, services, and utilities. Discriminated report states and typed cooperative entities reduce ambiguity when the UI moves between collecting, ready, stale, offline, active, and completed states.

Important decisions are implemented as deterministic functions before they reach side effects. The task planner calculates status and score from deadline, priority, duration, completion, and capped reschedule influence. Raid utilities calculate bosses, combo multipliers, damage, and XP. Progression derives level and streak changes. Analytics and Study Oracle evidence use compatibility fallbacks and explicit thresholds. Gemini is allowed to phrase verified evidence, but it is not allowed to invent the underlying facts or replace the task recommender.

### 4. Database-Authoritative Transactions

Rules that affect shared state or rewards are placed at the persistence boundary. Solo completion delegates to one authenticated RPC instead of performing several client-controlled inserts and XP updates. Cooperative contribution uses a row lock, immutable contribution event, HP update, reward-event insertion, and progression update inside PostgreSQL transactions.

This design prevents the classic concurrent read-subtract-write race, keeps membership and reward checks close to the data, and makes mobile retries safe. Stable completion keys, unique focus-session contributions, unique raid/member rewards, and `reward_processed_at` turn unreliable network delivery into idempotent operations instead of duplicate progress.

### 5. Security and Privacy by Design

StudyRaid combines client scoping, RLS, foreign keys, restricted grants, authenticated RPCs, and server-side secret management. The mobile client never contains a service-role key or Gemini secret. Social profile search returns only the user ID and username required for friend discovery. Party and leaderboard reads are restricted to members, invitees, the signed-in user, or accepted friends.

AI output is treated as untrusted input. The Edge Function verifies authentication, constructs deterministic evidence, minimises data sent to Gemini, parses structured JSON, checks evidence references and category alignment, rejects duplicate/unsupported categories, blocks emojis and unsupported quantities, and rejects wording that competes with the Smart Task Planner before caching or displaying a report.

### 6. Evolutionary Schema Design and Backward Compatibility

The schema evolved additively from the early task/focus prototype. Migration logic adds fields with `IF NOT EXISTS`, backfills safe defaults, converts older deadline and interruption representations, and adds constraints only after legacy data has been normalised. Analytics and Oracle evidence prefer the richest current fields but still read older session shapes. The raid service reports a human-readable migration message when an authoritative RPC is missing instead of hiding the deployment mismatch.

These choices let development continue across milestone branches and hosted database versions without discarding existing student history.

### 7. Realtime Resilience and Single Source of Truth

Realtime events are deliberately treated as invalidation rather than authority. The submitting client applies the authenticated RPC response immediately; other party clients refetch committed rows when an event arrives. The hook also refetches after subscription, reconnect, and foreground return and removes its channel during cleanup.

Keeping PostgreSQL as the single source of truth avoids fragile client-side conflict merging and allows a missed WebSocket event to recover through the next authoritative fetch.

### 8. Quality Control, Documentation, and Honest Limitations

TypeScript validation and the automated test suite provide repeatable checks for domain logic and service contracts. `docs/TESTING.md`, `docs/COOPERATIVE_RAIDS.md`, and `docs/STUDY_ORACLE.md` record test cases, setup, architecture, privacy boundaries, deployment steps, and live-verification procedures. User-facing error messages distinguish temporary retryable failures from permanent validation failures.

Documentation separates automated evidence from live-environment evidence. Passing TypeScript tests does not prove PostgreSQL row-lock behaviour, two-device Realtime delivery, deployed RLS, or an external Gemini call. Those behaviours are retained as explicit manual/live validation gates instead of being presented as already covered.

## Validation and Testing Strategy

### Validation Commands

```bash
npm run typecheck
npm test
```

`npm run typecheck` checks TypeScript correctness across the app without producing build output. `npm test` compiles the test project with `tsconfig.test.json` and runs the compiled test runner.

On 23 July 2026, the current `main` branch passed TypeScript validation and **16/16 automated tests**. On 22 July 2026, the combined `feature/personal-ai-insights` snapshot, which already contains the cooperative-raids implementation, passed TypeScript validation and **23/23 automated tests**. The larger count adds week-boundary and Study Oracle coverage and replaces the original client-table integration boundary with the authoritative raid RPC boundary.

### Test Planning and Case Design

Each test has a level, objective, expected result, and pass/fail evidence. Test cases were selected using positive and negative cases, boundary value analysis, black-box user-flow thinking, and white-box checks for important algorithms.

The original Milestone 2 risk areas are task recommendation correctness, raid combat fairness, streak and level calculation, analytics aggregation, and raid completion persistence. These areas remain important because they connect multiple features and are highly visible during an evaluator demo.

Milestone 3 adds new risk areas: local week boundaries, one-minute cooperative contribution eligibility, duplicate reward prevention, concurrent boss damage, party privacy, Realtime recovery, Study Oracle evidence thresholds, AI-output validation, report caching, and the boundary between descriptive insights and task recommendation. These are tested at the lowest reliable level: pure rules in unit tests, service boundaries in integration tests, the product loop in system testing, PostgreSQL behavior in the rollback-only SQL suite, and device/provider behavior through focused live validation.

### Unit Testing

Unit tests cover pure functions in `src/utils/` and the shared Study Oracle evidence engine. They do not render React Native UI, access a live Supabase project, or call Gemini, which makes them deterministic and fast.

| Area | Test Objective | Evidence |
| --- | --- | --- |
| Task ranking | Completed tasks are excluded from recommendation | `tests/unit/taskRanking.test.ts` |
| Task ranking | Overdue tasks outrank future tasks | `tests/unit/taskRanking.test.ts` |
| Task ranking | Priority, duration, and reschedule boost affect score | `tests/unit/taskRanking.test.ts` |
| Raid formulas | Urgent near-deadline tasks generate harder bosses | `tests/unit/raid.test.ts` |
| Raid formulas | Interruptions reduce combo and damage | `tests/unit/raid.test.ts` |
| Raid formulas | Raid result contains task link, damage, boss result, and XP | `tests/unit/raid.test.ts` |
| Progression | Level increases every 100 XP | `tests/unit/progression.test.ts` |
| Progression | Same-day study does not inflate streak | `tests/unit/progression.test.ts` |
| Progression | Consecutive days increase streak and gaps reset it | `tests/unit/progression.test.ts` |
| Analytics | Session minutes fall back from `actual_minutes` to legacy `duration_seconds` | `tests/unit/analytics.test.ts` |
| Analytics | Module effort falls back through linked tasks | `tests/unit/analytics.test.ts` |
| Analytics | Weekly trend, completion stats, and interruptions are aggregated correctly | `tests/unit/analytics.test.ts` |
| Week boundaries | A leaderboard week begins at local Monday midnight | `tests/unit/week.test.ts` |
| Week boundaries | Sunday maps to the preceding Monday rather than the following week | `tests/unit/week.test.ts` |
| Study Oracle | One session is insufficient for an inferred focus pattern | `tests/unit/studyOracle.test.ts` |
| Study Oracle | Two or three suitable sessions produce traceable focus, balance, and interruption evidence | `tests/unit/studyOracle.test.ts` |
| Study Oracle | Module workload pressure is reported without exposing or selecting an individual task | `tests/unit/studyOracle.test.ts` |
| Study Oracle | Unknown evidence references and competing task recommendations are rejected | `tests/unit/studyOracle.test.ts` |
| Study Oracle | Relevant task or session changes produce a different source signature and invalidate stale cache input | `tests/unit/studyOracle.test.ts` |

The first 12 rows retain the original task, raid, progression, and analytics unit coverage. The extension snapshot adds two week-boundary tests and five Study Oracle tests, producing 19 unit tests in the current 23-test combined suite.

### Integration Testing

Integration tests verify that multiple modules work together across the service boundary. The original `main` implementation exposes `saveRaidCompletionWithClient()` so tests can inject a mocked Supabase table client while production uses the real client through `saveRaidCompletion()`. The cooperative extension keeps the same injectable service pattern but changes the persistence boundary to the authenticated `complete_solo_raid` RPC.

| Flow | Test Objective | Expected Result | Evidence |
| --- | --- | --- | --- |
| Raid completion save - merged `main` | Save focus evidence, raid history, and user progress | Inserts into `focus_sessions` and `raid_sessions`, then upserts `user_progress` | `tests/integration/raidService.test.ts` on `main` |
| Schema migration fallback - merged `main` | Enriched focus-session insert fails on an older schema | Service retries with the legacy focus-session shape | `tests/integration/raidService.test.ts` on `main` |
| Missing schema warning - merged `main` | Raid/progress tables are missing from the live schema cache | Service returns a readable schema warning instead of hiding the issue | `tests/integration/raidService.test.ts` on `main` |
| Authoritative completion delegation - extension snapshot | Save a solo raid without trusting client-calculated damage, XP, level, or streak | Service calls `complete_solo_raid` with timer evidence and returns the RPC's persisted focus-session ID and progress | `tests/integration/raidService.test.ts` on `feature/personal-ai-insights` |
| Idempotent retry - extension snapshot | Retry the same completion after a temporary failure | Service preserves and resubmits the same completion key so the database can return the existing reward | `tests/integration/raidService.test.ts` on `feature/personal-ai-insights` |
| Missing authoritative migration - extension snapshot | `complete_solo_raid` is unavailable | Service returns readable migration guidance rather than reporting false success | `tests/integration/raidService.test.ts` on `feature/personal-ai-insights` |

The two groups describe the persistence boundary before and after cooperative hardening; all six cases do not execute in one branch run. `main` currently runs the first three, while the combined extension snapshot runs the final three.

### Automated System Testing

System testing covers the complete StudyRaid loop from a user's perspective, but runs it automatically through domain modules instead of a mobile device. This gives repeatable evidence that the product loop is connected end to end.

Implemented system flow:

```text
Create tasks
  -> recommend the urgent task
  -> generate a raid boss
  -> convert focused time into damage and XP
  -> save focus, raid, and progress data through the service layer
  -> build analytics from the saved focus session
```

Evidence: `tests/system/coreLoop.test.ts`.

The system test verifies that the recommended task is selected, the correct urgent boss is generated, focus time produces damage, XP is persisted, today's study time increases, module effort is attributed to the task module, and interruption-free session rate becomes 100%.

On `main`, the flow uses the original injected table client. On the combined extension snapshot, the same system journey uses a mocked authoritative RPC response. This confirms that planning, combat, persistence, progression, and analytics remain connected after the service boundary changes. Cooperative multi-user behavior and external Gemini behavior remain outside this automated system test because they require PostgreSQL transactions, multiple authenticated clients, Realtime delivery, or a deployed provider.

### Cooperative Raid Database and Realtime Testing

The TypeScript runner cannot emulate PostgreSQL row locks, RLS, transaction isolation, database grants, or WebSocket delivery. `supabase/tests/cooperative_raids.sql` is therefore maintained as a separate rollback-only SQL integration suite to run against a disposable local or test Supabase database after applying `supabase/schema.sql` and every timestamped migration.

The SQL suite checks:

- self-request, duplicate-request, and friendship validation;
- canonical friendship creation and private social visibility;
- party ownership, invitations, membership, owner transfer, and owner-only permanent deletion;
- one active raid per party and valid party membership before contribution;
- a five-minute partial focus attempt with a 15-minute plan dealing 60 damage;
- one-focus-session contribution idempotency and non-negative boss HP;
- immutable party reward events and blocked direct XP editing;
- raid leaderboard aggregation and friends-only progression leaderboard privacy;
- RLS visibility for private parties, raids, contributions, and rewards.

The project documentation records a focused linked-database fixture in which an ended five-minute attempt with `completed = false` reduced Party Titan from 1,000 HP to 940 before rollback. This verifies the partial-session rule in that fixture, but it does not replace rerunning the complete SQL suite after schema changes.

Realtime validation requires two authenticated clients:

1. Open the same active Party Titan on both clients.
2. Complete Party Focus on client A and confirm that A applies the authoritative RPC result immediately.
3. Confirm client B receives the invalidation event and refetches the committed HP, contribution feed, and ranking.
4. Background and restore client B and confirm that it refetches authoritative state.
5. Retry the same focus-session contribution and confirm damage and completion XP are not duplicated.
6. Submit near-simultaneous contributions and confirm the row-locked database result preserves both valid damage events without negative HP.

### Study Oracle Edge Function Testing

`tests/unit/studyOracle.test.ts` validates the deterministic evidence engine and semantic guardrails around Gemini output without requiring a network call. It checks evidence thresholds, supported categories, source-signature changes, evidence/category matching, prohibited individual-task recommendations, and invalid-model-output rejection.

A deployed integration check additionally requires the `study_insight_reports` migration, a deployed `generate-study-insights` Edge Function, `GEMINI_API_KEY` stored in Supabase secrets, and an authenticated test user. The live check should confirm:

- automatic generation without a chatbot prompt or manual refresh action;
- user-isolated task, focus-session, and cached-report access through RLS;
- 24-hour ready-report and six-hour collecting-report cache reuse;
- source-signature invalidation after relevant task or focus changes;
- one to three validated insights with authoritative evidence statements;
- safe use of an older cached report during a temporary provider failure;
- primary/fallback model, timeout, quota, and model-not-found handling;
- absence of API keys, raw task titles, usernames, emails, tokens, or raw server errors in client responses.

### User Testing Plan

User testing will be conducted with students who match the target audience. The goal is to evaluate whether users understand the StudyRaid loop without developer explanation: plan work, choose a recommended task, start a raid, recover from interruption, and interpret analytics.

| User Story | Task | Observation Focus | Success Criteria |
| --- | --- | --- | --- |
| As a student, I want to record academic work clearly | Create three tasks with different modules, deadlines, durations, and priorities | Discoverability, form labels, validation feedback | User creates valid tasks without external help |
| As a student, I want to know what to do next | Identify the recommended task and explain why it was ranked first | Conceptual model, recommendation transparency | User can describe deadline/priority influence |
| As a student, I want to focus on a task | Start a raid from the recommended task | Affordance, navigation flow, task-to-raid continuity | User reaches active raid screen smoothly |
| As a student, I want distraction feedback | Background the app during an active raid, then resume | Feedback, constraints, interruption messaging | User understands why interruption count increased |
| As a student, I want progress feedback | End the raid and read the result screen | Feedback, game-to-productivity mapping | User understands damage, XP, and progress summary |
| As a student, I want to reflect on study habits | Open analytics and interpret the new session | Comprehension, chart readability | User identifies study time, module effort, and interruption insight |
| As a student, I want my sustained study effort to feel cumulative | Complete enough raids to cross a 100-XP boundary, then compare the result screen, Home XP bar, and Analytics XP bar | Level-transition feedback, progress consistency, numerical comprehension | User recognises the level increase, explains the `x / 100 XP` bar, and sees the same stored total across the progression views |
| As a student, I want personalised reflection without another task recommender | Record enough task and focus history, open Home and Analytics, and interpret the automatically generated Study Oracle report | Report discoverability, evidence clarity, distinction from Smart Task Planner | User explains that Study Oracle describes historical patterns while the Smart Task Planner selects what to work on next |
| As a student, I want accountability with friends | Search for an exact username, send and accept a friend request, then create or join a private raid party | Friend-flow discoverability, privacy expectations, invitation and invite-code clarity | User forms the intended friendship and enters the correct private party without seeing unrelated users' private data |
| As a student, I want my focus time to help a shared goal | Start Party Focus, study for at least one full minute, end the attempt, and inspect the shared Party Titan | Shared-raid context, minimum-duration rule, contribution feedback | User understands that actual focused time contributes once to the selected boss and can identify the resulting HP reduction |
| As a student, I want cooperative progress to remain understandable across devices | Keep the same party raid open on a second client while the first client contributes, then background and restore the second client | Realtime feedback, reconnect behaviour, authoritative-state consistency | Both clients eventually show the same committed boss HP, contribution feed, and raid ranking after refetching |
| As a student, I want to continue studying with the same party | From the cooperative result, use Back to Party and Start Another Party Focus | Navigation continuity, retained party context, repeated-focus affordance | The same party reopens with refreshed raid data, and another focus setup targets the same active shared boss instead of Solo Raid |
| As a student, I want friendly competition without losing privacy | Compare the current raid ranking and the Friends progression leaderboard | Ranking comprehension, distinction between raid damage and lifetime XP, privacy scope | User understands both rankings and sees only themselves, party members where relevant, and accepted friends in the appropriate view |
| As a student, I want control over party membership | Leave a party as a member, transfer ownership when required, and inspect the owner's permanent delete action | Role clarity, ownership transition, destructive-action warning | A member can leave safely, ownership moves predictably, and only the owner can permanently delete the party after understanding the warning |

Feedback will be recorded as observations, user quotes, bugs found, severity, and follow-up action. This mirrors the sample README approach where automated tests provide repeatable correctness evidence and user testing provides usability evidence.

### Remaining Validation Gaps

Before merging a feature branch, the repeatable minimum quality gate is a clean TypeScript check, all branch-appropriate automated tests passing, review of the intended diff, and documentation that matches the implemented code and schema. Database changes also require the rollback-only SQL suite and live RLS/grant checks. Realtime or Edge Function changes add two-client or authenticated deployed checks respectively.

- No full end-to-end mobile UI automation has been added yet.
- AppState interruption detection still requires manual device or simulator checking.
- Supabase RLS policies and table/function grants should be re-tested in a live project after every schema change.
- The 23 TypeScript tests do not execute the cooperative SQL suite, open two Realtime clients, deploy an Edge Function, or call Gemini.
- PostgreSQL row locking, simultaneous contributions, duplicate reward protection, and Realtime reconnection require focused database or two-client validation.
- Study Oracle model availability, quota behavior, timeout/fallback handling, cache reuse, provider failure, and deployed RLS require an authenticated live integration check.
- User testing outcomes have not been claimed as completed until participant observations, quotes, bugs, severity, and follow-up actions are recorded.
- Cooperative raids and Study Oracle are not part of `main` until their feature commits are reviewed and merged; passing tests on the combined branch are implementation evidence, not proof of current production deployment.

## Local Setup and Build Commands

Install dependencies:

```bash
npm install
```

Create an environment file:

```powershell
Copy-Item .env.example .env
```

Fill in `.env`:

```text
EXPO_PUBLIC_SUPABASE_URL=your_supabase_project_url
EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your_supabase_publishable_or_anon_key
```

Run the Supabase schema:

1. Create a Supabase project.
2. Open the SQL Editor.
3. Run `supabase/schema.sql`.
4. Run every file in `supabase/migrations/` in timestamp order, through `20260720134125_study_oracle_reports.sql`.
5. Confirm the original tables plus the friendship, party, group raid, contribution, reward-event, and `study_insight_reports` tables exist.
6. Confirm RLS is enabled and that `group_raids` and `group_raid_contributions` are in the `supabase_realtime` publication.

Configure and deploy Study Oracle:

```powershell
npx supabase secrets set GEMINI_API_KEY=your_google_ai_studio_key
npx supabase functions deploy generate-study-insights
```

`GEMINI_API_KEY` is a server-side Supabase secret. Do not place it in the Expo `.env` file or use an `EXPO_PUBLIC_` name. Study Oracle uses the stable, free-tier-supported `gemini-3.5-flash` model and automatically falls back to `gemini-3.1-flash-lite` during transient provider failures.

Start Expo:

```bash
npx expo start --clear
```

Run TypeScript validation:

```bash
npm run typecheck
```

Create an Android preview APK:

```bash
npx eas-cli build --platform android --profile preview
```

If local certificate issues affect EAS CLI on this machine, use:

```powershell
$env:NODE_OPTIONS='--use-system-ca'
npx eas-cli build --platform android --profile preview
```
