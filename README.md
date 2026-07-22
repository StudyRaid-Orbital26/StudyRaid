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
