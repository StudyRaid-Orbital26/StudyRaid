# StudyRaid Milestone 2 README

Team Name: Taskonauts

Team Members: Khai En and Bryan

Student Numbers: A0315595W and A0315141W

Proposed Level of Achievement: Apollo 11

Project Type: Expo React Native mobile study productivity app with Supabase Auth and PostgreSQL backend

Milestone 2 Status: Core productivity prototype with task planning, recommendation logic, focus sessions, distraction detection, solo dungeon raids, XP/streak progression, productivity analytics, and secured database persistence.

StudyRaid helps students move through a complete study loop: record academic work, decide what to do next, start a focused study session, receive immediate game feedback, save study evidence, and review analytics. The current implementation is no longer just a proof of concept. It now contains the main technical spine of the product: structured task data, scoring algorithms, mobile timer state, AppState interruption handling, deterministic combat formulas, progression persistence, analytics aggregation, and Supabase row-level security.

This README is written as a Milestone 2 engineering report. It documents what has been built so far, the logic behind the features, the data model, the architecture, the engineering practices used, known limitations, and the work planned for the next milestone.


<div style="page-break-after: always;"></div>


## 1. Motivation

Many students do not struggle because they are unwilling to study. They struggle because academic work arrives from many places at once: tutorials, readings, quizzes, project meetings, revision sessions, labs, graded assignments, and exam preparation. A plain to-do list records this work, but it often does not help the student decide what to do first.

StudyRaid was designed around this gap. A useful student productivity app should understand deadlines, module context, estimated effort, priority, focus quality, and long-term consistency. It should help the student answer practical questions such as: which task is most urgent, which module has received the most attention, whether study sessions are being interrupted, and whether effort is becoming more consistent over time.

The project also explores how gamification can support real work rather than distract from it. In StudyRaid, combat progress is tied to actual focus-session data. Longer and less interrupted sessions deal more damage and award more XP. This creates a simple rule: game rewards should represent studying, not merely opening the app.

The Milestone 2 goal was therefore to turn the Milestone 1 prototype into a working core loop. The app now supports creating structured tasks, ranking them, selecting a task for a focus raid, detecting interruptions, saving session evidence, converting focus into damage and XP, and showing analytics from the stored data.


<div style="page-break-after: always;"></div>


## 2. Current Milestone 2 Scope

The current prototype supports the following implemented features:

- Email and password registration and login through Supabase Auth.
- Username collection during registration and profile creation through a database trigger.
- Persisted login sessions using AsyncStorage in the Supabase client.
- Academic task creation with title, module code, deadline date, deadline time, estimated duration, and priority.
- Task persistence in Supabase PostgreSQL, scoped to the signed-in user.
- Automatic overdue status calculation and database update when tasks pass their deadline.
- Task filtering by module and status.
- Task completion, deletion, and overdue-task rescheduling.
- Explainable task recommendation and ranking.
- Recommended next task card with a direct Start Raid action.
- Solo dungeon focus raid with selectable duration and optional task linking.
- AppState-based interruption detection during active raids.
- Deterministic boss generation, damage calculation, combo calculation, XP reward calculation, and boss defeat logic.
- Persistence of focus session data, raid session data, and user progress data.
- XP, level, current streak, longest streak, and last study date tracking.
- Productivity analytics for study time, module effort, task completion, weekly trend, focus consistency, and interruption insights.
- Supabase Row Level Security policies for private user data.
- Additive schema migrations and fallback save paths for compatibility with older database rows.

The current prototype intentionally does not yet include cooperative group raids, Supabase Realtime shared boss updates, AI-generated study insights, full end-to-end UI automation, or a full design-system polish pass. These remain planned for the next milestone.


<div style="page-break-after: always;"></div>


## 3. Product Loop

StudyRaid is built around a single repeatable loop:

1. The student creates academic tasks with module, deadline, estimated time, and priority.
2. The dashboard ranks open tasks and recommends the next task to attempt.
3. The student starts a solo focus raid, optionally linked to the recommended task.
4. The app tracks focused time and detects interruptions when the app leaves the active state.
5. Focused time becomes raid damage through a deterministic combat formula.
6. The raid result is saved as both focus evidence and game progress.
7. XP, level, and streak values are updated.
8. Analytics aggregate task and session data into useful summaries.

This loop is important because it connects planning, execution, motivation, and reflection. Without the task planner, the focus timer has no academic context. Without the focus engine, the planner cannot measure whether work was actually attempted. Without analytics, the student cannot reflect on their habits. Without the raid layer, the app loses the motivational identity that makes StudyRaid distinct from a normal timer.

The implementation keeps this loop explicit in the codebase. `DashboardScreen` owns planning and task recommendation display, `RaidScreen` owns focus execution and combat state, `raidService` owns persistence of raid completion, and `AnalyticsScreen` turns stored tasks and focus sessions into summaries.


<div style="page-break-after: always;"></div>


## 4. Tech Stack

Frontend and mobile runtime:

- Expo SDK 54
- React 19
- React Native 0.81
- TypeScript
- React Native AppState for mobile interruption detection
- Native React Native Views for analytics charts and custom cards

Backend and persistence:

- Supabase Auth for registration, login, session management, and user identity
- Supabase PostgreSQL for profiles, tasks, focus sessions, raid sessions, and progress
- Supabase Row Level Security for user-specific access control
- Supabase client stored in `lib/supabase.ts`
- AsyncStorage for persisted auth sessions on mobile

Development and delivery:

- `npm run typecheck` for TypeScript validation
- EAS preview configuration for Android internal testing
- Environment variables for Supabase URL and public key
- Additive SQL schema updates for safer migration from earlier prototype data

The stack was kept intentionally lightweight. For example, the analytics chart is implemented using React Native Views instead of adding a charting library. This reduces dependency risk and keeps the milestone demo easy to explain.


<div style="page-break-after: always;"></div>


## 5. Repository Structure

Current important files and folders:

```text
App.tsx                         Main app shell, auth state, tab state, task operations
lib/supabase.ts                 Supabase client and session persistence
supabase/schema.sql             Database tables, migrations, RLS policies, trigger
src/screens/AuthScreen.tsx      Login and registration UI
src/screens/DashboardScreen.tsx Task dashboard, filters, recommended task, task form
src/screens/RaidScreen.tsx      Focus raid setup, timer, interruption handling, result state
src/screens/RaidResultScreen.tsx Raid result presentation
src/screens/AnalyticsScreen.tsx Analytics data loading and dashboard composition
src/services/raidService.ts     Raid completion persistence and progress updates
src/utils/taskRanking.ts        Task status, deadline formatting, scoring, ranking
src/utils/raid.ts               Boss generation, combo, damage, XP, result construction
src/utils/progression.ts        XP level and streak update rules
src/utils/analytics.ts          Study analytics aggregation helpers
src/types/                      Shared TypeScript data contracts
src/components/                 Reusable cards, inputs, buttons, charts, raid widgets
assets/raid-scenes/             Boss images used by the raid system
```

The structure demonstrates separation of concerns. Screens are responsible for user interaction and layout. Utility modules contain pure logic that can be tested without rendering React Native UI. Service modules coordinate database writes. Types are shared across screens, utilities, and services so that feature contracts remain explicit.


<div style="page-break-after: always;"></div>


## 6. Architecture Overview

The current app uses a simple layered architecture:

```text
User
  -> React Native screens
  -> Reusable UI components
  -> Utility logic modules
  -> Service modules
  -> Supabase client
  -> Supabase Auth and PostgreSQL
  -> Row Level Security policies
```

Main runtime flow:

```text
App.tsx
  loads Supabase auth session
  loads user profile and tasks
  renders one of: Dashboard, Raid, Analytics
  passes callbacks for task updates and raid completion

DashboardScreen
  ranks tasks through taskRanking.ts
  displays recommended task and task list
  calls App.tsx callbacks for create, complete, delete, reschedule, start raid

RaidScreen
  generates boss through raid.ts
  tracks active timer and interruptions
  builds final RaidResult
  calls App.tsx -> raidService.saveRaidCompletion

raidService.ts
  inserts focus session
  inserts raid session
  upserts user_progress
  returns updated progress or schema warning

AnalyticsScreen
  fetches user tasks and focus_sessions
  normalizes older session rows
  builds analytics through analytics.ts
  renders summary cards and charts
```

The app currently uses local tab state in `App.tsx` instead of a navigation library. This is appropriate for the milestone because there are only three main authenticated surfaces: Home, Focus, and Analytics. It keeps the prototype understandable while still allowing the core logic to be demonstrated.


<div style="page-break-after: always;"></div>


## 7. Database Design

The Supabase schema currently contains five main tables.

`profiles` stores one row per Supabase Auth user. It contains the user id, username, and created timestamp. A database trigger creates the profile when a new auth user is inserted. If a username is supplied in auth metadata, that value is used. Otherwise the trigger falls back to the email prefix and adds a suffix if needed to avoid collisions.

`tasks` stores academic tasks. Each task belongs to a user and includes title, module code, deadline, estimated minutes, priority, status, completion timestamp, rescheduled count, and created timestamp. The schema enforces priority values, status values, positive estimated minutes, and non-negative reschedule counts.

`focus_sessions` stores the study evidence produced by focus sessions or raids. It includes optional task and module links, planned minutes, actual minutes, completion flag, interruption count, legacy duration seconds, started time, ended time, and legacy interrupted boolean. Keeping legacy fields allows older prototype rows to remain useful.

`raid_sessions` stores game results: linked task, module, task title, planned duration, focused seconds, interruption count, damage dealt, boss name, boss HP values, boss defeat flag, XP gained, combo multiplier, and created timestamp.

`user_progress` stores persistent gamification state: total XP, level, current streak, longest streak, last study date, and updated timestamp.

The schema also adds useful indexes such as `(user_id, started_at desc)` for focus sessions and `(user_id, created_at desc)` for raid sessions. These support efficient user-scoped dashboard and analytics queries.


<div style="page-break-after: always;"></div>


## 8. Row Level Security and Data Privacy

StudyRaid stores private student productivity data, so every table that contains user-owned data has Row Level Security enabled.

Implemented RLS policies include:

- Users can view and update only their own profile.
- Users can select, insert, update, and delete only their own tasks.
- Users can view and insert only their own focus sessions.
- A focus session may reference a task only if that task belongs to the same authenticated user.
- Users can view and insert only their own raid sessions.
- A raid session may reference a task only if that task belongs to the same authenticated user.
- Users can view, insert, and update only their own progress row.

This is important engineering evidence because privacy is enforced at the database layer, not only in the frontend. The app still filters by `session.user.id`, but RLS prevents accidental cross-user access even if a client query is written incorrectly.

The frontend uses only public Supabase configuration values through environment variables. Service role keys are not used in the mobile app, which is necessary because a mobile frontend cannot safely hide privileged secrets.


<div style="page-break-after: always;"></div>


## 9. Feature 1 - Authentication and Profile Foundation

What the feature does:

Users can register, log in, stay signed in, and log out. During registration, a username is collected and sent through Supabase auth metadata. The database trigger creates the matching row in `profiles`.

Implementation details:

- `App.tsx` calls `supabase.auth.getSession()` during startup.
- `supabase.auth.onAuthStateChange()` keeps the UI in sync with login/logout changes.
- Registration uses `supabase.auth.signUp()` with username metadata.
- Login uses `supabase.auth.signInWithPassword()`.
- Logout uses `supabase.auth.signOut()` and clears local form state.
- `lib/supabase.ts` configures session persistence through AsyncStorage.

Engineering decisions:

The profile creation trigger handles both explicit usernames and fallback usernames. This avoids a common issue where users register successfully but do not yet have an application profile, especially when email confirmation is enabled.

The app separates authentication UI into `AuthScreen`, while `App.tsx` owns session state and data loading. This keeps auth rendering separate from backend orchestration.

Current limitation:

The app does not yet include profile editing, password reset, or email verification UX beyond the basic Supabase flow. These are lower priority than the core study loop for Milestone 2.


<div style="page-break-after: always;"></div>


## 10. Feature 2 - Smart Task and Deadline Planner

### Feature Purpose

The Smart Task and Deadline Planner is the foundation of the StudyRaid productivity loop. It lets a student convert an unstructured academic workload into actionable tasks that the rest of the app can understand. Instead of storing only a task title, each task records its academic module, exact deadline, expected duration, priority, current status, completion time, and how many times it has been rescheduled.

This structured information is deliberately collected because it is reused across the system. Deadline and priority influence task ranking, the selected task can be taken directly into a focus raid, the module code attributes later focus sessions to the correct module, and completion state contributes to analytics. The planner is therefore not an isolated CRUD screen; it is the data source that connects planning, execution, gamification, and reflection.

### User Workflow

The primary workflow is designed to be short and explicit:

1. The student opens the dashboard and enters a task title, module code, deadline date, deadline time, estimated duration, and priority.
2. `TaskForm` sends the values to `App.tsx`, which validates and normalizes the input before any database write occurs.
3. The task is inserted into Supabase with the authenticated user's id and an initial status of `pending` or `overdue`.
4. `DashboardScreen` reloads the user's task list, ranks it, and displays the task with its deadline, remaining time, duration, score, priority, and status.
5. The student can filter tasks by module or status, mark a task as complete, delete it, or reschedule it if it has become overdue.
6. The top recommended task can be passed directly to the solo raid screen, so the student can move from deciding what to do into focused execution without re-entering task information.

The task cards are intentionally information-dense but still mobile-friendly. `TaskCard` shows a rank badge, module code, deadline, time remaining, expected duration, priority, recommendation score, status, and any rescheduling history. This makes the planner useful even before the user opens the separate recommendation explanation.

### Input Validation and Normalization

The planner validates data on the client before inserting it into Supabase. This improves feedback for the student and avoids storing incomplete task records.

- Titles must contain non-whitespace text.
- Module codes must contain non-whitespace text and are normalized to uppercase, so `cs2030`, `CS2030`, and `Cs2030` are treated consistently.
- Deadline dates must use `YYYY-MM-DD` and times must use `HH:MM` before they are converted into an ISO timestamp.
- Estimated duration must be positive. The parser accepts minutes such as `90` or `90 min`, and hours such as `2h` or `2 hours`, before storing one integer minute value.
- Priority is selected from a constrained set: `low`, `medium`, `high`, or `urgent`.

The duration parser is a small but useful usability detail. Students can enter a natural estimate in either hours or minutes, while the rest of the system works with a single `estimated_minutes` field. This makes later comparison and ranking logic simpler because the task model has one consistent unit.

### Task Lifecycle and Deadline Handling

Each task is in one of three states:

```text
pending   -> task is open and its deadline has not passed
overdue   -> task is open and its deadline has passed
completed -> task was explicitly marked complete by the student
```

The app calculates an effective status whenever tasks are loaded. A completed task remains completed even if its old deadline is in the past. For every other task, the planner compares `deadline_at` against the current time. If the deadline has passed, the task is treated as overdue both in local state and, when necessary, updated in Supabase. This avoids stale UI where a task continues to appear pending simply because the app stayed open across a deadline.

Completing a task updates both `status` and `completed_at`. The timestamp is useful future evidence for analytics and study insights because it can distinguish an open task from one that was completed after its deadline.

### Overdue Recovery and Rescheduling

An overdue task does not disappear or silently receive a new deadline. Instead, the task card clearly marks it as overdue and offers a reschedule action. The student must choose the new date and time, then the app validates the replacement deadline using the same date-time parser used during task creation.

When the reschedule succeeds, the app updates:

```text
deadline_at        = selected replacement deadline
status             = pending or overdue, based on the replacement deadline
rescheduled_count  = previous count + 1
```

This is an intentional product and engineering decision. Academic deadlines have real consequences, so automatically inventing a new deadline would hide missed work rather than helping the student plan recovery. Recording `rescheduled_count` also preserves useful context: the dashboard can show that a task has been moved, and the recommendation algorithm can give repeatedly deferred work a small capped visibility boost without allowing it to overwhelm every other urgent task.

### Database Model and Data Integrity

The `tasks` table in `supabase/schema.sql` stores the following core fields:

```text
id, user_id, title, module_code, deadline_at, estimated_minutes,
priority, status, completed_at, rescheduled_count, created_at
```

The database reinforces the client-side checks with constraints. Priority is limited to the four supported values, status is limited to `pending`, `completed`, and `overdue`, estimated minutes must be greater than zero, and rescheduled counts cannot be negative. `user_id` references the authenticated Supabase user, so tasks are attached to a real account rather than a device-local list.

The schema is also migration-aware. It uses additive `alter table ... add column if not exists` statements and backfills missing values for older rows. This allowed the original Milestone 1 task prototype to evolve into the richer Milestone 2 planner without discarding existing student data.

### Privacy and Access Control

Task data is private by default. Supabase Row Level Security is enabled on `public.tasks`, with separate policies for selecting, inserting, updating, and deleting. Each policy checks that `auth.uid()` matches the task's `user_id`.

The frontend reinforces this rule by scoping task operations to `session.user.id`. For example, task completion, deletion, and rescheduling all include both the task id and the current user id in the query. The frontend check improves correctness in the UI, while Row Level Security provides the real protection at the database boundary.

### Connection to Other Features

The planner supplies inputs to the rest of StudyRaid:

- The Task Recommendation Algorithm uses deadline, priority, estimated duration, status, and reschedule count to rank work.
- The recommended task card can launch a raid with the selected task already attached.
- Raid boss difficulty and identity depend on the selected task's priority and deadline proximity.
- Focus sessions inherit task and module context for module-wise analytics.
- Analytics use task status and completion timestamps to calculate task completion statistics.

This reuse of one well-defined task model reduces duplicated data entry and ensures different parts of the app are referring to the same academic work item.

### Engineering Decisions and Current Limitations

The implementation separates responsibilities: `TaskForm` owns data entry, `TaskCard` owns task-specific controls and reschedule UI, `DashboardScreen` owns filtering and ranked presentation, `App.tsx` owns validation and Supabase mutations, and `taskRanking.ts` owns the recommendation logic. This keeps the planner understandable and makes its pure logic easier to test.

For Milestone 2, editing every field of a task after creation is not yet implemented. The highest-value lifecycle actions are present: create, filter, complete, delete, detect overdue work, and explicitly reschedule overdue tasks. A later iteration can add full editing, calendar views, recurring tasks, and richer task categories without changing the central data model.


<div style="page-break-after: always;"></div>


## 11. Feature 3 - Task Recommendation Algorithm

What the feature does:

The recommendation engine ranks tasks so that students can see what to work on next. The dashboard highlights one recommended task and displays all tasks in ranked order.

Implemented scoring formula:

```text
recommendation_score = urgency_score + priority_score + duration_adjustment + reschedule_score
```

Priority scores:

```text
low = 8
medium = 16
high = 28
urgent = 40
```

Urgency scores:

```text
overdue = 80 + min(5, overdue_days) * 4
due within 1 day = 60
due within 3 days = 45
due within 7 days = 30
due later = 15
```

Duration adjustment:

```text
+10 if estimated_minutes <= 60 and deadline is within 3 days
+6  if estimated_minutes <= 120 and deadline is within 1 day
-8  if estimated_minutes >= 480 and deadline is more than 1 day away
0   otherwise
```

Reschedule score:

```text
min(rescheduled_count * 3, 12)
```

Completed tasks receive score 0 and are sorted below incomplete tasks. If two tasks have the same recommendation score, the earlier deadline ranks first.

Explanation logic:

The engine also produces user-facing reasons such as `Overdue task`, `Urgent deadline approaching`, `Due soon and high priority`, or `Short task that can be cleared quickly`. This makes the recommendation explainable instead of mysterious.

Engineering decisions:

The scoring lives in `src/utils/taskRanking.ts`, separate from UI and database code. This makes it deterministic, reusable, and easy to unit-test later. The algorithm is also intentionally simple enough to explain during an Orbital demo.


<div style="page-break-after: always;"></div>


## 12. Feature 4 - Focus Session Engine and Distraction Detection

### Purpose

The Focus Session Engine turns a study block into a measurable session that can be linked to an academic task or run as free study. Its main job is to capture how long the student focused, whether attention was interrupted, and which task or module received the effort. The session result is then reused by the raid combat, XP, progress, and analytics features documented in the following sections.

The primary Milestone 2 experience lives in `src/screens/RaidScreen.tsx`. It is a focus timer presented as a solo dungeon raid, but the underlying behaviour is a conventional focus-session engine: configure a session, run a timer, detect interruptions, finish the session, and persist the result.

### Session Setup

Before a session starts, the student chooses:

- A planned duration of 15, 25, 45, or 60 minutes.
- An incomplete task to link to the session, or a free-study option when no task should be attributed.

Only tasks whose status is not `completed` are available for selection. Linking a task lets the app carry its title, module code, deadline, and priority into the focus result. This gives later features useful context without forcing students to create a task for every study block.

At the start of a session, the engine records the wall-clock start time and resets all live state:

```text
elapsedSeconds = 0
uninterruptedSeconds = 0
interruptions = 0
paused = false
```

The selected task, planned duration, and generated raid boss remain fixed for the active session. This avoids mid-session changes affecting the evidence or combat result.

### Timer Lifecycle

The session has three explicit modes:

```text
setup  -> student selects task and duration
active -> timer, interruption handling, pause/resume controls
result -> final session result is displayed and saved
```

While the mode is `active` and the session is not paused, a one-second interval increments both `elapsedSeconds` and `uninterruptedSeconds`. The first value measures total focused time for the session. The second measures the current uninterrupted streak and is used by the combat engine to calculate the combo multiplier.

The session can end in two ways:

1. Automatic finish: when elapsed time reaches the selected duration.
2. Manual finish: when the student presses `End Raid`.

The student can also pause and resume manually. Manual pauses do not count as distractions; they simply stop both timer counters until the student resumes.

`finishingRef` prevents duplicate completion writes when automatic and manual finish paths happen close together.

### Distraction Detection

StudyRaid uses React Native `AppState` as a privacy-conscious proxy for distraction. The app does not inspect other applications, notifications, screen contents, or device activity. Instead, it detects when the StudyRaid app leaves the active foreground state during an active, unpaused session.

An interruption is recorded only when all of the following are true:

- The session is in `active` mode.
- The session is not already paused.
- The previous app state was `active`.
- The next app state is no longer `active`.
- At least five seconds have passed since the previous recorded interruption.

When an interruption is detected, the engine:

1. Increments `interruptions` by one.
2. Resets `uninterruptedSeconds` to zero, ending the current combo streak.
3. Pauses the session so focused time does not continue while the app is in the background.
4. Shows the message: `Interruption detected. Combo reset. Resume when ready.`

The five-second cooldown avoids double-counting one app switch when mobile platforms emit multiple lifecycle transitions, such as `active -> inactive -> background`.

This model is deliberately transparent. Leaving the study session has an immediate, explainable consequence, but it is not presented as anti-cheat or surveillance. Students can resume when they return to the app.

### Result Construction and Persistence

When a session finishes, `buildRaidResult()` constructs one deterministic result from the selected task, planned duration, focused seconds, uninterrupted seconds, interruption count, and start time. The result is sent to `saveRaidCompletion()` in `src/services/raidService.ts`.

The focus-session record stores the following evidence in `public.focus_sessions`:

| Field | Purpose |
| --- | --- |
| `user_id` | Identifies the signed-in student who owns the session. |
| `task_id` | Optional link to the selected task. |
| `module_code` | Supports module-level analytics even when a task is later changed or removed. |
| `planned_minutes` | The chosen focus duration. |
| `actual_minutes` and `duration_seconds` | The measured focus time in current and legacy-compatible forms. |
| `completed` | Indicates whether focused time reached the planned duration. |
| `interruption_count` | Stores the exact number of detected interruptions. |
| `interrupted` | Legacy boolean retained for older rows and compatibility. |
| `started_at` and `ended_at` | Provide a time range for history and weekly analytics. |

The initial save attempts the full enriched row. If the live Supabase schema has not yet been upgraded to include the newer columns, the service falls back to the earlier minimal shape containing duration, timestamps, and the legacy interruption boolean. This protects basic study-time data during schema rollout while showing a clear warning for features that require the latest schema.

Row Level Security restricts focus-session access to the session owner. The database policy also verifies that a linked task belongs to the same authenticated user.

### How the Data Is Used

The focus engine is shared infrastructure rather than an isolated timer:

- **Dungeon raids:** uninterrupted time determines combo strength, while interruption count reduces damage and XP.
- **Progression:** valid sessions contribute to XP, levels, and study streaks.
- **Analytics:** sessions contribute to daily and weekly study time, module effort, average session length, focus consistency, and interruption insights.
- **Task context:** linked task and module metadata show which academic work received study effort.

Analytics prefers the detailed `actual_minutes` and `interruption_count` fields. For records created by earlier prototype versions, it falls back to `duration_seconds` and the `interrupted` boolean so historical sessions remain useful.

### Evaluator Test Flow

1. Create at least one incomplete task, then open the Focus tab.
2. Select a task or choose free study, then select a duration.
3. Start the raid and confirm the countdown and focused-time indicators begin updating.
4. Background the app once, then return to it.
5. Confirm the session is paused, the interruption count increases, and the combo is reset.
6. Resume the session, allow it to run briefly, then end it manually.
7. Confirm the result screen appears and the session saves without a crash.
8. Open Analytics and confirm the new session contributes to time and interruption metrics.

### Current Limitations

- AppState detects foreground/background transitions, not the exact reason for a distraction.
- The engine does not capture interruption timestamps or the duration spent away from the app.
- Manual pauses are intentionally not treated as interruptions.
- The timer is designed for the active app lifecycle and is not a background timer.
- The current focus experience is coupled to the solo raid interface; a separate plain timer mode can be added later if users need a lower-friction study workflow.

These trade-offs keep the feature explainable, privacy-respecting, and suitable for a mobile productivity prototype while still creating data that supports meaningful game mechanics and analytics.


<div style="page-break-after: always;"></div>


## 13. Feature 5 - Dungeon Raid Combat System

### Feature Purpose

The Solo Raid system turns a timed study session into a deterministic 2D adventure-game encounter. It gives the student an immediate visual reason to stay focused while keeping the underlying behaviour tied to real study evidence. A student selects a task and session length, faces a boss generated from that task's urgency, and deals damage only through active focused time. The raid layer is therefore an extension of the focus engine, not a separate mini-game.

The feature connects four parts of the product loop:

```text
Task metadata -> boss difficulty -> focused study time -> damage and XP -> saved evidence and analytics
```

### User Workflow

1. The student opens the Focus tab and selects either an open task or a free study raid.
2. The student chooses a planned duration of 15, 25, 45, or 60 minutes.
3. The app generates a boss, its HP, its difficulty label, and the pixel-adventure battle scene.
4. The active raid screen displays the boss HP bar, countdown, selected task, module, damage, combo, interruption count, pause/resume control, and end-raid control.
5. While the session is running, focused seconds increase damage. Longer uninterrupted focus builds the combo multiplier.
6. When the student finishes manually or the countdown reaches zero, the app calculates the final result, shows a raid result screen, and saves the relevant focus and raid data.

The UI uses a stone-framed adventure-game presentation, but the controls remain standard React Native UI elements so the experience remains readable and practical on a mobile screen.

### Boss Generation and Difficulty

`src/utils/raid.ts` generates the boss from the selected task and planned session duration. The base HP is intentionally simple and predictable:

```text
15 minutes or less -> 150 HP
16 to 25 minutes  -> 300 HP
26 to 45 minutes  -> 550 HP
46 to 60 minutes  -> 800 HP
```

Task priority changes both the visual boss identity and the HP multiplier:

```text
Low priority    -> Slime King        -> Easy     -> 0.9x HP
Medium priority -> Deadline Goblin   -> Medium   -> 1.0x HP
High priority   -> Exam Dragon       -> Hard     -> 1.2x HP
Urgent priority -> Assignment Wraith -> Urgent   -> 1.3x HP
Free study      -> Focus Phantom     -> Normal   -> 1.0x HP
```

Deadline urgency adds a second multiplier:

```text
Overdue or due within 1 day -> 1.2x HP
Due within 3 days           -> 1.1x HP
Due later                   -> 1.0x HP
```

For example, a 25-minute high-priority task due tomorrow begins with 300 base HP, then applies the 1.2 priority multiplier and 1.2 deadline multiplier. The final boss HP is rounded to an integer. This gives a concrete product reason for task metadata to matter after task creation.

### Focus Time, Combo, and Damage

Damage is deterministic so it is explainable, testable, and fair. There is no random critical-hit mechanic. Focused minutes are converted into base damage, then multiplied by the current uninterrupted-focus combo and reduced by the interruption penalty.

```text
base damage = floor((focused seconds / 60) * 12 * combo multiplier)
final damage = base damage after interruption penalty
boss remaining HP = max(0, boss max HP - final damage)
```

The combo rewards sustained focus:

```text
Less than 5 uninterrupted minutes -> x1.0
At least 5 uninterrupted minutes  -> x1.1
At least 10 uninterrupted minutes -> x1.2
At least 20 uninterrupted minutes -> x1.4
At least 30 uninterrupted minutes -> x1.5
```

If the boss reaches zero HP before the countdown ends, the student can continue the session. The timer stays active and any extra focus time still contributes to damage and XP. This avoids incentivising the student to stop studying simply because the visual encounter has already been cleared.

### Pause and Interruption Rules

StudyRaid distinguishes between an intentional pause and an unplanned interruption.

**Manual pause:**

- The countdown stops.
- No focused time, damage, or combo progress is added while paused.
- The interruption counter does not increase.
- The current combo is preserved.

**Leaving StudyRaid while the raid is running:**

- React Native `AppState` detects the app moving away from the active state.
- The interruption counter increases once.
- The uninterrupted-focus counter resets, returning the combo to x1.0.
- The raid automatically pauses.
- The student sees an interruption message on returning and can resume when ready.

**Leaving StudyRaid while the raid is already manually paused:**

- No additional interruption is recorded.
- The raid remains paused.

Internal navigation is treated differently from leaving the app. Switching from Focus to Home or Analytics does not count as an interruption and does not discard the active raid. `App.tsx` keeps the raid screen mounted while another tab is displayed, so returning to Focus restores the same session state. This is important because reviewing analytics inside StudyRaid is not evidence that the student was distracted.

The final interruption penalty is applied to both damage and XP:

```text
0 interruptions  -> 100% of calculated damage and XP
1 interruption   -> 90%
2 interruptions  -> 75%
3 or more         -> 60%
```

### Completion, Results, and Persistence

A raid can end in two ways:

- The student taps **End Raid** to finish early or intentionally stop.
- The timer reaches its planned duration and completes automatically.

In both cases, `RaidScreen` builds a `RaidResult` containing the linked task, focused seconds, interruptions, damage, boss HP, defeat status, combo, and XP. The result screen then shows the outcome and any available progress values.

`src/services/raidService.ts` persists the completion in three stages:

1. Insert a `focus_sessions` row so the focused time contributes to analytics.
2. Insert a `raid_sessions` row with combat-specific evidence such as boss HP, damage, and XP.
3. Upsert `user_progress` to update total XP, level, streak, and longest streak.

The service first attempts to write enriched focus-session fields. If an older live Supabase schema does not yet include those fields, it falls back to the earlier minimal focus-session shape so study time is not silently lost. Raid history and progression still require the latest `supabase/schema.sql` to be applied.

Analytics intentionally count a raid only after it has been finalised and saved. An active or paused raid is not yet study evidence because it may still be resumed, ended early, or abandoned. Once a raid is finalised, its focus-session row contributes to total study time, module effort, weekly trends, focus consistency, and interruption insights.

### Engineering Decisions and Current Limitations

The combat formulas live in pure utility functions, while `RaidScreen` manages interaction state and `raidService` handles Supabase writes. This separation makes the formulas straightforward to unit test and keeps database code out of the UI layer.

The current active-raid state survives internal tab switches during the current app run. It is not yet restored after a full app termination or device restart because active-session recovery is not persisted to AsyncStorage. That is a deliberate Milestone 2 limitation. A future improvement would persist an active raid checkpoint locally, then reconcile it when the app reopens.


<div style="page-break-after: always;"></div>


## 14. Feature 6 - XP, Level, and Streak Progression

What the feature does:

After a raid completes, StudyRaid awards XP and updates progress. Progress is stored in `user_progress`, which allows the app to remember total XP, level, current streak, longest streak, and last study date.

XP reward logic:

A session earns no XP if focused time is under 60 seconds or damage is zero. If the boss is defeated, XP is calculated as:

```text
base_xp = duration_minutes * 2 + priority_bonus
```

Priority bonus:

```text
free = 0
low = 0
medium = 5
high = 12
urgent = 18
```

If the boss is not defeated, the app awards a smaller participation reward:

```text
base_xp = floor(duration_minutes * 0.5)
```

The same interruption penalty curve used for damage is applied to XP.

Level logic:

```text
level = floor(total_xp / 100) + 1
```

Streak logic:

- If the last study date is today, the current streak remains unchanged.
- If the last study date was yesterday, the streak increases by 1.
- Otherwise, the streak resets to 1 for a valid session.
- The longest streak is updated if the new current streak is higher.

Engineering decisions:

Progression calculations live in `src/utils/progression.ts`, while persistence lives in `raidService.ts`. This separation lets the formulas remain pure and keeps Supabase writes out of the calculation module.


<div style="page-break-after: always;"></div>


## 15. Feature 7 - Productivity Analytics

What the feature does:

The analytics dashboard helps students understand how they are studying. It fetches the signed-in user's tasks and focus sessions, normalizes old and new rows, builds aggregate statistics, and renders a mobile-friendly dashboard.

Implemented analytics:

- Study time today.
- Study time this week.
- Number of completed tasks.
- Number of focus sessions this week.
- Module-wise study effort.
- Task completion statistics.
- Weekly study trend across seven days.
- Focus consistency, including active days, current streak, average active-day time, average session length, and sessions this week.
- Interruption insights, including percentage of interruption-free sessions, average interruptions per session, and most interrupted module.

Core aggregation logic:

`analytics.ts` calculates the current week from Monday to Sunday. Study minutes are derived from `actual_minutes` when available, then from legacy `duration_seconds`, then from start/end timestamps. This fallback order keeps older prototype data useful.

Module effort is grouped by `module_code`, using the session module when present or falling back to the linked task's module code. Module codes are normalized to uppercase.

Weekly study trend builds seven day buckets from the current week's Monday. Each focus session contributes minutes to the bucket that contains its `started_at` timestamp.

Interruption insights prefer exact `interruption_count`. If that field is not present on older rows, the analytics code falls back to the legacy `interrupted` boolean.

Engineering decisions:

Analytics logic is separated into pure helper functions under `src/utils/analytics.ts`. The screen fetches and renders data, but the calculations are isolated. This keeps the dashboard maintainable and future-testable.


<div style="page-break-after: always;"></div>


## 16. Persistence Flow for Raid Completion

When a raid finishes, the app performs multiple related writes:

1. Insert a focus session row.
2. Insert a raid session row.
3. Load the existing user progress row.
4. Calculate the next XP, level, and streak values.
5. Upsert the progress row.
6. Return the updated progress and any non-fatal save warnings.

`saveRaidCompletion()` coordinates this flow in `src/services/raidService.ts`.

Fallback behaviour:

The app first tries to save the enriched focus session fields, including task link, module code, planned minutes, actual minutes, completion flag, interruption count, legacy duration seconds, started time, ended time, and legacy interrupted boolean.

If that insert fails because the live database has not yet received the latest schema, the app falls back to inserting the older focus session shape with only duration, timestamps, and interrupted flag. This means study time is not lost just because optional newer columns are missing.

Schema warning behaviour:

Raid session and progress persistence require newer tables. If those tables are missing from the live database schema cache, the service returns a human-readable warning saying that the raid was completed and study time was saved, but the latest schema is needed for raid history, XP, levels, and streak persistence.

Engineering decisions:

This is a practical migration strategy for a student project. It lets the app remain usable during schema rollout while still encouraging the team to apply the latest SQL before demos.


<div style="page-break-after: always;"></div>


## 17. User Interface Implementation

The UI is designed for mobile use and milestone demonstration clarity.

Dashboard:

- Header with logo and logout action.
- Signed-in user card.
- Recommended next task card.
- Task creation form.
- Ranked task list with status, deadline, remaining time, estimated duration, score, priority, and reschedule count.
- Module and status filters.
- Clear empty states for no tasks and no matching tasks.

Raid screen:

- Setup mode with duration selection and task selection.
- Active mode with boss card, countdown timer, task metadata, combo, damage, interruptions, pause/resume, and end raid actions.
- Result mode with saving state, boss outcome, XP gained, and progress summary.

Analytics screen:

- Summary grid for current study metrics.
- Module breakdown card.
- Task completion card.
- Weekly study chart built with React Native Views.
- Focus consistency card.
- Interruption insights card.

Engineering decisions:

Reusable components such as `PrimaryButton`, `AppInput`, `RecommendedTaskCard`, `TaskCard`, `RaidStatsCard`, `BattleCard`, and analytics cards reduce duplication. Styling uses a shared color module and consistent 8px card radii, which helps the app feel unified across screens.


<div style="page-break-after: always;"></div>


## 18. Software Engineering Practices Evidence

This section documents the software engineering practices used while building StudyRaid. The sample Milestone 3 READMEs place version control, testing, security, architecture, and project process under software engineering evidence; StudyRaid follows the same idea, but the details below are grounded in this repository's Expo, TypeScript, and Supabase implementation.

### Version Control with Git

StudyRaid uses Git as the source-control backbone for implementation, review, and milestone delivery. The repository history shows that major work was developed through named branches and merged back into `main`, including feature branches such as `feature/focus-timer`, `feature/smart-task-planner`, `feature/productivity-analytics`, and `feature/gamified-dungeon-raid`, as well as a fix branch for EAS/Supabase preview deployment setup. This keeps each feature area isolated while it is being developed and reduces the risk that unfinished work breaks the main application flow.

The branch naming style makes the intent of each change visible before opening the code. `feature/...` branches are used for new product capability, `fix/...` branches are used for correction and deployment work, and `docs/...` branches are used for documentation updates. Recent merge commits also show pull-request based integration, such as the smart task planner, productivity analytics, and gamified raid features being merged into `main` through GitHub pull requests. This gives the team a clearer review boundary: implementation can be checked feature by feature before it becomes part of the stable milestone branch.

Git is also useful for milestone accountability. The commit sequence shows how StudyRaid evolved incrementally rather than through one large rewrite: authentication and focus work came first, followed by task planning, analytics, raid combat, and deployment preparation. That history matters because the current app is an integration of several subsystems, and version control provides a way to trace when each subsystem entered the product.

### Modular Architecture and Separation of Concerns

The app is structured so that UI, domain logic, and persistence do not all live in one place. Screens such as `DashboardScreen`, `RaidScreen`, and `AnalyticsScreen` own user interaction and screen state. Reusable components such as `PrimaryButton`, `AppInput`, `TaskCard`, `RecommendedTaskCard`, `BattleCard`, `RaidStatsCard`, and analytics cards keep repeated UI patterns out of screen files.

Business rules are moved into utility modules where they can be reasoned about and tested separately:

- `src/utils/taskRanking.ts` handles task status, deadline formatting, score calculation, ranked task ordering, and recommendation selection.
- `src/utils/raid.ts` handles boss generation, combo calculation, damage calculation, XP reward calculation, and final raid result construction.
- `src/utils/progression.ts` handles level and streak updates from XP and study dates.
- `src/utils/analytics.ts` turns stored tasks and focus sessions into study-time, module, weekly trend, consistency, and interruption summaries.

Database coordination is kept in service modules rather than embedded directly in combat formulas. `src/services/raidService.ts` coordinates the multi-step raid completion flow: save focus evidence, save raid history, read or create progress, and update XP/streak values. This separation makes the pure calculations easier to test and makes persistence failures easier to handle in one place.

### Type Safety and Code Quality

TypeScript is used across screens, components, services, utilities, and shared types. Shared type definitions in `src/types` describe the shape of tasks, raid results, progress records, analytics inputs, and analytics outputs. This reduces mismatches between the UI and the backend fields, especially because several features share the same data. For example, a task can appear in the dashboard, influence recommendation scoring, prefill a raid, be referenced by a saved focus session, and contribute to analytics.

The project uses `npm run typecheck` as the fastest whole-app correctness check. This runs the TypeScript compiler without emitting JavaScript and catches type regressions before the app is run on a device. A separate `tsconfig.test.json` is used for the test build so test helpers and test files can be compiled without changing the mobile app build path.

### Database Design, Migration Safety, and Security

StudyRaid uses Supabase PostgreSQL as the persistent data layer. The schema is not just a collection of loose tables; it encodes several safety rules that support the frontend:

- Foreign keys preserve relationships between authenticated users, profiles, tasks, focus sessions, raid sessions, and progress records.
- Check constraints protect fields such as task priority, task status, estimated minutes, interruption count, focused seconds, damage, XP, level, and streak values.
- Indexes support likely query patterns for user-scoped dashboard, history, and analytics reads.
- Additive `create table if not exists` and `alter table ... add column if not exists` statements allow the schema to evolve from earlier prototype versions without discarding old data.

Security is handled at both the frontend and database layers. The frontend sends user-scoped queries using the active Supabase Auth session, but the database also enables Row Level Security on private tables. Policies check `auth.uid()` so users can only view or modify their own profiles, tasks, focus sessions, raid sessions, and progress records. This is stronger than relying only on UI filtering because an incorrect client query should still be blocked by the database.

Environment variables are used for Supabase public configuration, while privileged service-role keys are not used in the mobile app. This follows the correct mobile security model: anything bundled into a client app must be treated as public.

### Compatibility and Defensive Persistence

The app includes compatibility paths for older data and partially upgraded schemas. `raidService.ts` first attempts to insert the enriched focus-session shape used by the current schema. If the live Supabase schema is still on an older version, the service falls back to a minimal focus-session insert so basic study evidence is not lost. Raid history and progress still require the latest schema, but the user receives a clear warning instead of a silent failure.

Analytics functions also support legacy rows. Study minutes prefer `actual_minutes`, then fall back to `duration_seconds`, then to timestamp differences. Interruption insights prefer `interruption_count`, while still understanding the older `interrupted` boolean. This makes the app more resilient during milestone transitions because earlier prototype data can remain useful.

### Automated Testing and Quality Control

StudyRaid now includes a lightweight automated test harness under `tests/`. The tests are grouped by scope:

- Unit tests check pure functions for task ranking, raid formulas, progression rules, and analytics calculations.
- Integration tests check `saveRaidCompletionWithClient()` with a mocked Supabase client, including the normal save path, fallback focus-session insert path, and schema-warning path.
- A system-style core-loop test checks the plan -> recommend -> raid -> persist -> analytics flow across several modules.

The project exposes these checks through `npm test`, which first builds the TypeScript test files and then runs the compiled test runner. This gives the team a repeatable way to catch regressions in the logic-heavy parts of the app without needing a device emulator for every change.

Manual quality control is still important for mobile behaviour that is hard to cover with the current harness. The milestone demo flow checks registration/login, task creation, recommendation ranking, raid launch, AppState interruption detection, raid result saving, progress updates, and analytics refresh. In future milestones, this can be extended with React Native component tests or end-to-end UI automation.

### Iterative Delivery and Deployment Readiness

The app was built through milestone-sized iterations. Instead of replacing the Milestone 1 prototype, new features were integrated into the existing app shell and connected through shared user identity. Auth, tasks, recommendations, focus sessions, raids, progress, and analytics now form one core loop rather than separate demos.

Deployment readiness is supported through Expo and EAS configuration. `eas.json` provides a preview build path for Android internal testing, and the README includes both a hosted preview build link and local setup instructions. This supports evaluator testing without requiring every reviewer to clone the repository and configure Supabase locally.

### Documentation and Traceability

This README is itself part of the engineering process. It documents the current architecture, feature behaviour, database schema, test strategy, known limitations, and future plans. The feature sections intentionally reference implementation files and data fields so future contributors can trace a written claim back to the code that implements it.

Known limitations are documented separately rather than hidden. Examples include the lack of cooperative real-time raids, the AppState-based nature of distraction detection, the absence of full UI automation, and the current need to keep multi-write raid completion coordinated from the service layer. Stating these limitations makes the next milestone easier to plan and reduces the risk of overclaiming what the prototype currently does.


<div style="page-break-after: always;"></div>


## 19. Validation and Testing Strategy

StudyRaid now uses a multi-level testing strategy to satisfy the Apollo / Artemis expectation of automated unit, integration, system, and user testing. The automated suite is intentionally lightweight: it runs through TypeScript and Node without requiring an emulator, but still exercises the highest-risk business rules in the prototype.

Validation commands:

```bash
npm run typecheck
npm test
```

`npm run typecheck` checks TypeScript correctness across the app without producing build output. `npm test` compiles the test project with `tsconfig.test.json` and runs the compiled test runner.

### Test Planning and Case Design

The test plan follows the same structure used in the sample READMEs: each test has a level, objective, expected result, and pass/fail evidence. Test cases were selected using positive and negative cases, boundary value analysis, black-box user-flow thinking, and white-box checks for important algorithms.

The main risk areas for Milestone 2 are task recommendation correctness, raid combat fairness, streak and level calculation, analytics aggregation, and raid completion persistence. These areas were prioritised because they connect multiple features and would be highly visible during an evaluator demo.

### Unit Testing

Unit tests cover pure functions in `src/utils/`. They do not touch React Native UI or Supabase, which makes them deterministic and fast.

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

### Integration Testing

Integration tests verify that multiple modules work together across the service boundary. `raidService.ts` exposes `saveRaidCompletionWithClient()` so tests can inject a mocked Supabase client while the production app still uses the real client through `saveRaidCompletion()`.

| Flow | Test Objective | Expected Result | Evidence |
| --- | --- | --- | --- |
| Raid completion save | Save focus evidence, raid history, and user progress | Inserts into `focus_sessions` and `raid_sessions`, then upserts `user_progress` | `tests/integration/raidService.test.ts` |
| Schema migration fallback | Enriched focus-session insert fails on an older schema | Service retries with the legacy focus-session shape | `tests/integration/raidService.test.ts` |
| Missing schema warning | Raid/progress tables are missing from live schema cache | Service returns a readable schema warning instead of hiding the issue | `tests/integration/raidService.test.ts` |

### System Testing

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

### Automated Test Results

Latest local automated result:

```text
npm test
16/16 tests passed
```

Latest production type validation:

```text
npm run typecheck
passed
```

The full test case matrix is documented in `docs/TESTING.md`.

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

Feedback will be recorded as observations, user quotes, bugs found, severity, and follow-up action. This mirrors the sample README approach where automated tests provide repeatable correctness evidence and user testing provides usability evidence.

Remaining validation gaps:

- No full end-to-end mobile UI automation has been added yet.
- AppState interruption detection still requires manual device or simulator checking.
- Supabase RLS policies should be re-tested in a live project after every schema change.


<div style="page-break-after: always;"></div>


## 20. Milestone 2 Progress Against Plan

Originally planned for Milestone 2:

- Full task manager with deadlines, priorities, and estimated durations.
- Task recommendation logic.
- Focus session timer.
- Basic AppState distraction detection.
- Completed focus sessions stored in Supabase.
- Basic analytics for study time and module breakdown.
- Tests for task logic, recommendation logic, and service flows.

Completed so far:

- Structured task creation, display, filtering, completion, deletion, overdue detection, and overdue rescheduling.
- Deterministic recommendation engine with score and reason labels.
- Focus raid timer with duration selection, task linking, pause/resume, automatic finish, and manual finish.
- AppState interruption detection with interruption count and combo reset.
- Focus session persistence, including enriched and fallback save paths.
- Solo dungeon raid system with boss generation, damage, combo, XP, boss defeat, and result screen.
- User progress persistence with XP, level, current streak, longest streak, and last study date.
- Analytics dashboard with study time, module effort, task completion, weekly trend, focus consistency, and interruption insights.
- Supabase schema expanded to support raid sessions and user progress.
- Automated unit, integration, and system-style tests for the core logic and persistence flow.

Still pending:

- Cooperative group raids and realtime sync.
- Personalised study insight generation.
- Full end-to-end mobile UI automation.
- Broader visual polish and screenshots for final documentation.

Milestone 2 exceeded the original basic analytics and focus-session scope by adding solo raid combat and progression earlier than originally planned.


<div style="page-break-after: always;"></div>


## 21. Known Limitations and Risks

Known limitations:

- The current app uses a local tab state instead of a full navigation library.
- Task editing is limited to completion, deletion, and overdue deadline rescheduling.
- Interruption detection uses AppState and therefore treats app backgrounding as the main distraction signal.
- The focus engine does not yet record detailed interruption timestamps or interruption durations.
- Raid persistence is client-coordinated and not yet wrapped in a database transaction or RPC.
- Duplicate reward prevention is not yet fully implemented through idempotency keys.
- Cooperative raid groups and realtime shared boss state are not implemented yet.
- Full end-to-end mobile UI automation has not been added yet.
- AI study insights are not implemented yet.

Risk mitigation:

- Keep formulas deterministic and centralized so they can be tested before Milestone 3.
- Move multi-write raid completion into a Supabase RPC if concurrency becomes important.
- Add a processed session id or reward idempotency key before cooperative raids.
- Continue enforcing privacy through RLS rather than trusting only frontend filters.
- Keep analytics rule-based and explainable before adding AI wording.
- Prioritise core reliability over adding too many game features.


<div style="page-break-after: always;"></div>


## 22. Milestone 3 Plan

The next milestone should focus on hardening and extending the current loop rather than rewriting it.

Priority 1: Testing and reliability

- Expand automated coverage for React Native component behaviour and AppState interruption flows.
- Add live Supabase validation checks for RLS policies after schema changes.
- Add duplicate reward prevention for completed sessions.
- Consider moving raid completion into a database function for atomicity.

Priority 2: Cooperative raid groups

- Add group tables, membership tables, and group raid tables.
- Add invite-code or membership-based joining.
- Add shared boss HP and contribution history.
- Use Supabase Realtime only for active group raid state.
- Enforce group access through RLS.

Priority 3: Personalised study insights

- Start with deterministic rule-based insights from existing analytics.
- Example: highlight modules with low study time, high interruption rate, or high overdue count.
- Add AI only as an optional wording layer if the rule-based system is stable.

Priority 4: Documentation and demo evidence

- Add screenshots of the dashboard, raid setup, active raid, result screen, and analytics dashboard.
- Add test result screenshots.
- Add diagrams for schema, architecture, and user flows.
- Add user testing observations and refinements.


<div style="page-break-after: always;"></div>


## 23. Evaluator Demo Instructions

Evaluators can test the prototype without cloning the repository by installing the Android preview build when the latest build link is inserted here:

```text
https://expo.dev/accounts/allahgek/projects/studyraid/builds/bb434340-6a7d-4dcc-a14b-334267af4a86
```

Use a provided test account:

```text
Email: <INSERT_TEST_EMAIL>
Password: <INSERT_TEST_PASSWORD>
```

Suggested demo flow:

1. Install and open the preview build.
2. Log in with the test account.
3. Create three tasks with different modules, deadlines, durations, and priorities.
4. Confirm the recommended task and ranked list are visible.
5. Start a raid from the recommended task.
6. Let the timer run briefly, then background the app to trigger interruption detection.
7. Resume and end the raid.
8. Confirm the result screen shows damage, boss outcome, XP, and progress.
9. Return to the dashboard and open analytics.
10. Confirm the focus session contributes to study time, module effort, and interruption insights.

The no-clone demo uses the team's hosted Supabase project, so evaluators do not need to set up environment variables, run SQL scripts, install dependencies, or clone this repository.


<div style="page-break-after: always;"></div>


## 24. Local Setup and Build Commands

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
4. Confirm `profiles`, `tasks`, `focus_sessions`, `raid_sessions`, and `user_progress` exist.
5. Confirm RLS is enabled and policies are present.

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


<div style="page-break-after: always;"></div>


## 25. Conclusion

StudyRaid has progressed from a basic authenticated task prototype into a working core productivity and gamification system. The Milestone 2 version now demonstrates meaningful software engineering work across frontend state management, database design, security policies, deterministic algorithms, mobile lifecycle handling, analytics aggregation, and incremental migration strategy.

The most important achievement is that the features are connected. A task is not just a database row; it affects recommendation ranking, raid boss difficulty, session module attribution, analytics, and progress. A focus session is not just a timer; it becomes study evidence, combat damage, XP, streak progress, and analytics input. This connected loop is what makes StudyRaid technically and product-wise stronger than a collection of isolated screens.

For Milestone 3, the strongest path is to add tests, harden reward persistence, and extend the current solo raid system into cooperative group raids with realtime updates. With those additions, StudyRaid will have a strong foundation for the final Apollo 11 submission.
