# StudyRaid Product Requirements Document

**Team:** Taskonauts  
**Members:** Khai En, Bryan  
**Target Level:** Apollo 11  
**Product Type:** Mobile study productivity application  
**Primary Platform:** Expo / React Native  
**Backend and Database:** Supabase Auth, Supabase PostgreSQL, Supabase Realtime  
**Styling:** NativeWind  
**Charts and Analytics:** Victory Native  

---

## 1. Product Summary

StudyRaid is a mobile productivity app for students who want a more structured, motivating, and reflective way to manage academic work.

The app combines academic task planning, focus sessions, distraction detection, gamified raid progression, cooperative accountability, analytics, and personalised study insights into one student-focused system.

StudyRaid is built around one main loop:

1. The student records academic tasks.
2. The app recommends what to work on next.
3. The student starts a focus session.
4. The app tracks focused time and detects distractions.
5. Focused time is converted into XP, streak progress, and raid damage.
6. The student reviews analytics and insights to improve future planning.

Unlike a normal to-do list or timer, StudyRaid connects planning, focused execution, motivation, and reflection. This gives the project enough product depth and software engineering complexity for Apollo 11, while remaining realistic within the Orbital timeline.

---

## 2. Problem Statement

Students often struggle with three related problems:

1. They do not always know what to study first.
2. They get distracted easily during independent study.
3. They have little feedback on whether their study habits are improving.

A student's workload is usually spread across modules, assignments, tutorials, readings, quizzes, project meetings, and revision sessions. Even when tasks are written down, students may still find it difficult to decide what should be done first.

Existing tools only solve parts of the problem:

- To-do list apps help users record tasks, but usually do not understand academic modules, deadlines, revision habits, or focused study time.
- Timer apps help users track time, but often do not connect focused time to academic tasks or long-term improvement.
- Gamified focus apps can be motivating, but may lack detailed task planning, analytics, and academic context.

StudyRaid addresses this gap by giving students one system for planning, focused execution, motivation, accountability, and reflection.

---

## 3. Product Goals

StudyRaid should:

- Help students organise academic tasks by module, deadline, estimated duration, and priority.
- Recommend what students should work on next based on urgency, priority, and task metadata.
- Encourage focused study by detecting app interruptions during sessions.
- Convert study effort into game progress through XP, streaks, and dungeon raid damage.
- Support cooperative accountability through shared raid groups and boss progress.
- Provide analytics on study time, module effort, task completion, and focus consistency.
- Generate personalised study insights from the user's task and session history.
- Demonstrate strong software engineering practices in planning, design, implementation, testing, and documentation.

---

## 4. Product Success Metrics

StudyRaid will be evaluated using both functional completion and user testing feedback.

| Metric | Target |
| --- | --- |
| Onboarding completion | At least 80% of testers can register and reach the dashboard without guidance |
| Task creation success | At least 80% of testers can create a module and task within 3 minutes |
| Focus session completion | At least 70% of testers can start and complete a focus session without help |
| Recommendation clarity | Average tester rating of at least 4/5 for whether the recommended task is understandable |
| Motivation usefulness | Average tester rating of at least 4/5 for whether the raid and progression system feels motivating |
| Analytics clarity | Average tester rating of at least 4/5 for whether the analytics dashboard is easy to interpret |
| System reliability | No duplicate XP or duplicate raid damage should be awarded for the same completed session |

These metrics will guide user testing and final refinement before Splashdown.

---

## 5. Non-Goals

For the Orbital version, StudyRaid will not attempt to:

- Replace full learning management systems such as Canvas or Moodle.
- Automatically import official school calendars unless time permits as an extension.
- Provide full social networking features such as public feeds, messaging, or friend discovery.
- Build a commercial-grade game system with advanced animations or complex graphics.
- Guarantee strict anti-cheat enforcement beyond reasonable session validation rules.
- Provide medical or psychological advice on productivity, attention, or stress.
- Depend fully on external AI services for the core user experience.

---

## 6. Target Users

### Primary User: Busy Undergraduate Student

This user is taking multiple modules and needs help prioritising deadlines, planning revision, and staying focused during independent study.

Needs:

- See academic work in one place.
- Decide what task to do next.
- Track actual study effort.
- Stay motivated over several weeks.
- Understand whether study time is balanced across modules.

Pain points:

- Feels overwhelmed by tasks across different modules.
- Gets distracted during solo study.
- Does not know whether enough time is being spent on each module.
- Has difficulty turning long-term goals into daily study actions.

### Secondary User: Accountability-Oriented Student

This user studies better when there is group pressure, shared progress, or friendly competition.

Needs:

- Join friends in a shared study goal.
- See personal contribution to group progress.
- Feel that individual focus sessions matter to the group.
- Stay motivated through cooperative progress.

Pain points:

- Loses motivation when studying alone.
- Wants visible accountability without needing constant manual updates.
- Finds normal study timers boring or easy to ignore.

---

## 7. User Stories

1. As a student who wants to keep track of schoolwork, I want to create modules, assignments, and study tasks so that I can organise my workload clearly.
2. As a student who wants to manage deadlines better, I want to set due dates, priorities, and estimated durations so that I do not miss important submissions.
3. As a student with many tasks, I want the app to recommend what I should work on next so that I can prioritise more easily.
4. As a student who struggles with phone distractions, I want to start a focus session where leaving the app affects my progress so that I am encouraged to stay focused.
5. As a student who wants to track effort, I want completed focus sessions to be saved so that I can review how much time I have spent studying.
6. As a student who finds studying monotonous, I want to deal damage to monsters and earn XP by completing focus sessions so that studying feels more rewarding.
7. As a student who wants consistent habits, I want to maintain streaks and level up over time so that I am motivated to study regularly.
8. As a student who wants accountability, I want to join a study raid group with friends so that we can encourage each other.
9. As a student in a group raid, I want my focus sessions to contribute to a shared boss fight so that studying with friends feels collaborative.
10. As a student who wants to improve my study routine, I want analytics on study time, completed tasks, and module-wise effort so that I can understand my habits.
11. As a student who wants personalised feedback, I want the app to generate useful study insights so that I can adjust how I plan and study.

---

## 8. Feature Priority and MVP Scope

To keep the project realistic, StudyRaid will be developed in layers.

| Priority | Feature | Reason |
| --- | --- | --- |
| P0 | Authentication, modules, task planner, task recommendation, focus sessions | Required for the app to work as a basic productivity tool |
| P1 | XP, streaks, solo raid damage, basic analytics | Adds the core gamified StudyRaid experience |
| P2 | Cooperative raid groups, Supabase Realtime, advanced analytics, personalised insights | Adds Apollo-level complexity after the core system is stable |
| Stretch | AI-assisted insight wording, achievements, additional raid balancing, calendar import | Implement only after the main system is reliable |

The minimum viable version is complete when a user can create academic tasks, receive a recommendation, complete a focus session, and see progress saved in the database.

The Apollo version is complete when the app also supports progression, raid damage, group raid contribution, analytics, and personalised insights.

---

## 9. Core Features

StudyRaid targets Apollo 11 with seven main product features. Authentication and database setup are treated as foundation work, while the features below represent the main product complexity.

---

### Feature 1: Smart Task and Deadline Planner

Users can create and manage academic tasks by module, title, due date, estimated duration, priority, and status. Tasks may represent assignments, tutorials, readings, revision sessions, quizzes, or project deliverables.

Functional requirements:

- Users can create, view, edit, and delete modules.
- Users can create, view, edit, and delete tasks.
- Users can assign each task to a module.
- Users can set due dates, estimated duration, priority, and completion status.
- Users can filter tasks by module, status, due date, and priority.
- The app calculates overdue and upcoming tasks.
- The app visually separates overdue, upcoming, and completed tasks.

Complexity justification:

- Requires relational data between users, modules, and tasks.
- Requires deadline handling, filtering, sorting, and status updates.
- Forms the base data layer for recommendations, focus sessions, analytics, and insights.
- Requires user-specific data access control through Supabase Row Level Security.

Acceptance criteria:

- Given a logged-in user, when the user creates a task, then the task is saved in Supabase and remains after restarting the app.
- Given a user edits a task, when the update is submitted, then the changed task fields are reflected in the database.
- Given User A and User B, when User A views their tasks, then User B's tasks are not visible.
- Given a task with a due date before today, when the task list loads, then it appears as overdue.
- Given a completed task, when the user filters for incomplete tasks, then the completed task is hidden.

---

### Feature 2: Task Recommendation Engine

The app recommends what the user should work on next using task metadata such as deadline urgency, priority, estimated duration, and completion status.

Functional requirements:

- Incomplete tasks are assigned a recommendation score.
- Overdue and soon-due tasks receive higher urgency scores.
- High-priority tasks are weighted more heavily.
- Completed tasks are excluded from recommendations.
- The dashboard highlights the top recommended task.
- The app should briefly explain why a task was recommended.

Proposed scoring formula:

```text
recommendation_score =
  urgency_score(due_date)
  + priority_score(priority)
  + overdue_bonus
  - duration_penalty_if_too_long_for_short_session
```

Example scoring factors:

| Factor | Example Rule |
| --- | --- |
| Due today | Large urgency bonus |
| Due within 2 days | Medium urgency bonus |
| Due within 7 days | Small urgency bonus |
| Overdue | Additional overdue bonus |
| High priority | Higher priority score |
| Completed task | Excluded from ranking |

Complexity justification:

- Goes beyond CRUD by adding decision-support logic.
- Requires task ranking, edge case handling, and explainable recommendation behaviour.
- Can be unit-tested independently from the UI and database.
- Provides a clear reason for using structured task metadata.

Acceptance criteria:

- Given two incomplete tasks with equal priority, when one is due earlier, then it receives a higher recommendation score.
- Given a completed task, when recommendations are calculated, then the task is excluded.
- Given two tasks with similar deadlines, when one has higher priority, then the higher-priority task ranks above the lower-priority task.
- Given the same task data, when the recommendation engine is run multiple times, then the ranking remains deterministic.
- Given no incomplete tasks, when the dashboard loads, then the app displays a clear empty-state message instead of an error.

---

### Feature 3: Focus Session Engine with Distraction Detection

Users can start timed study sessions linked to tasks or modules. During a session, the app tracks focus time and detects interruptions using React Native AppState when the user backgrounds the app or switches away.

Functional requirements:

- Users can start, pause, resume, complete, and cancel focus sessions.
- Sessions can optionally be linked to a task and module.
- App interruptions are recorded with timestamp and duration.
- Session validity is affected by interruption count or interruption duration.
- Completed sessions are saved to the database.
- Cancelled sessions should not award XP or raid damage.

Proposed interruption rules:

| Interruption Type | Duration | Effect |
| --- | --- | --- |
| Short interruption | Under 10 seconds | Recorded, but session remains valid |
| Medium interruption | 10 to 60 seconds | Session remains valid but receives a penalty |
| Long interruption | Above 60 seconds | Session may be marked distracted or invalid |

Complexity justification:

- Requires timer state management on a mobile app.
- Requires handling app foreground and background transitions.
- Requires recovery logic if the app is reopened after an interruption.
- Session records become inputs for XP, streaks, raid damage, analytics, and insights.

Acceptance criteria:

- Given a user starts a focus session, when the app remains open until the timer ends, then a valid session record is created.
- Given a user backgrounds the app during a session, when the user returns, then the interruption duration is recorded.
- Given a long interruption, when the session is completed, then the session is marked distracted or invalid according to the final rule.
- Given a cancelled session, when the user returns to the dashboard, then no XP or raid damage is awarded.
- Given a completed valid session, when the app saves it, then the session appears in the user's study history.

---

### Feature 4: Gamified Dungeon Raid Combat System

Completed focus sessions are converted into damage dealt to monsters or bosses. Longer and less interrupted sessions deal more damage.

Functional requirements:

- Each active raid has a boss with HP, difficulty, and status.
- Completing a valid focus session calculates damage.
- Damage is applied to the boss HP.
- A boss is defeated when HP reaches zero.
- Users can view raid progress after each session.
- Invalid sessions should deal no damage.

Proposed damage formula:

```text
base_damage = focused_minutes * difficulty_multiplier
distraction_penalty = interruption_minutes * penalty_rate
final_damage = max(0, base_damage - distraction_penalty)
```

Complexity justification:

- Requires game-state modelling and persistence.
- Requires deterministic damage formulas and balancing.
- Depends on focus session validity and progression rules.
- Makes StudyRaid meaningfully different from a simple timer app.

Acceptance criteria:

- Given a valid focus session, when the session is completed, then damage is calculated using the damage formula.
- Given a boss has remaining HP, when damage is applied, then boss HP decreases by the correct amount.
- Given damage exceeds remaining HP, when the update is applied, then boss HP becomes zero and not negative.
- Given a boss reaches zero HP, when the raid screen loads, then the boss is marked defeated.
- Given two sessions of equal length, when one has more interruption time, then it deals less damage.

---

### Feature 5: XP, Streak, and Progression System

Users gain XP, maintain study streaks, level up, and unlock achievements from consistent study behaviour.

Functional requirements:

- Users gain XP from valid focus sessions.
- Users may gain bonus XP from completed tasks.
- XP contributes to user levels.
- Streaks update based on daily study activity.
- Missed days reset or pause streaks based on the final selected rule.
- Achievements may be awarded for milestones such as total sessions, streak length, or boss defeats.

Complexity justification:

- Requires date-based logic and persistent progression data.
- Requires careful handling of time zones and daily boundaries.
- Interacts with focus sessions, task completion, and raid results.
- Requires safeguards to prevent duplicate XP from the same session.

Acceptance criteria:

- Given a valid focus session, when rewards are processed, then the user's XP increases.
- Given a user crosses a level threshold, when XP is updated, then the user's level increases.
- Given a user studies on consecutive days, when the streak is updated, then the current streak increases.
- Given a user misses a required day, when the streak is next calculated, then it resets according to the selected rule.
- Given the same session is submitted twice, when rewards are processed, then XP is awarded only once.

---

### Feature 6: Cooperative Raid Groups with Realtime Sync

Users can create or join raid groups. Group members contribute damage to a shared boss through completed focus sessions. Boss HP and member contributions update in near real time.

Functional requirements:

- Users can create a group raid.
- Users can join a group through an invite code or membership record.
- Each member's completed session contributes damage to the shared boss.
- Supabase Realtime updates boss HP across active clients.
- Group contribution history is visible to members.
- Users outside the group cannot view or modify the group raid.

Complexity justification:

- Requires many-to-many group membership logic.
- Requires shared state updates with multiple users.
- Requires conflict handling when users contribute at similar times.
- Requires realtime subscriptions and UI state synchronisation.
- Requires careful database security rules for group data.

Acceptance criteria:

- Given a group member completes a valid session, when damage is processed, then shared boss HP updates.
- Given another group member is viewing the raid, when boss HP changes, then the update appears without manual refresh.
- Given a user is not part of the group, when they attempt to view the group raid, then access is denied.
- Given two members contribute at similar times, when both updates are saved, then both damage events are preserved.
- Given a group member leaves or loses connection, when they reopen the raid screen, then the latest boss HP is fetched from the database.

---

### Feature 7: Productivity Analytics and Personalised Study Insights

The app turns task and focus session history into meaningful summaries, charts, and personalised study suggestions.

For the Orbital version, Study Oracle uses a hybrid pipeline. Deterministic code extracts explainable evidence from the user's stored data, then a Gemini model selects and interprets up to three supported patterns. The server validates every evidence reference and keeps the Smart Task and Deadline Planner as the only individual-task recommendation system.

Functional requirements:

- Users can view total study time over selected periods.
- Users can view module-wise study effort.
- Users can view task completion rate.
- Users can view focus consistency and interruption trends.
- Users can compare current week performance with previous weeks.
- The app generates study insights from historical behaviour.

Example analytics:

- Total focused minutes this week.
- Number of completed focus sessions.
- Module-wise study time.
- Task completion rate.
- Interruption count and interruption duration.
- Weekly study trend.

Example rule-based insights:

- If one module takes more than 50% of weekly study time: "Most of your study time this week was spent on [module]. Consider checking whether other modules need attention."
- If a user has three or more high-priority tasks due soon: "You have several urgent tasks due within the next few days. Consider prioritising these before starting lower-priority work."
- If interruption rate decreases compared to last week: "Your focus consistency improved compared to last week."
- If no sessions are recorded for several days: "You have not logged a focus session recently. Try starting with a short session."
- If the user often studies one module but has many overdue tasks in another module: "Your study time and task urgency may be unbalanced. Consider reviewing [module]."

Complexity justification:

- Requires aggregation over task and session data.
- Requires charting and time-series processing.
- Requires transforming raw records into user-facing conclusions.
- Can be extended into AI-assisted recommendations after reliable data is collected.
- Requires logic to avoid showing unsupported insights when there is insufficient data.

Acceptance criteria:

- Given a user has completed sessions this week, when the analytics dashboard loads, then weekly total study time is calculated correctly.
- Given sessions are linked to modules, when module breakdown is shown, then study time is grouped by module correctly.
- Given a user has insufficient history, when insights are generated, then the app shows a suitable empty state instead of unsupported claims.
- Given interruption data exists, when focus consistency is calculated, then the app uses the stored interruption records.
- Given User A views analytics, when the dashboard loads, then only User A's data is included.

---

## 10. Proposed Screens

| Screen | Purpose |
| --- | --- |
| Login / Register | Allows users to authenticate with Supabase Auth |
| Dashboard | Shows recommended task, upcoming deadlines, active raid, and recent progress |
| Task List | Shows all tasks with filtering and sorting |
| Task Form | Allows users to create or edit task details |
| Focus Session | Runs the timer and tracks interruptions |
| Session Summary | Shows focus result, XP earned, damage dealt, and interruptions |
| Raid Screen | Shows boss HP, raid status, and contribution history |
| Group Raid Screen | Shows group members and shared raid progress |
| Analytics Dashboard | Shows study time, module breakdown, completion trends, and insights |
| Profile / Progress | Shows XP, level, streak, and achievements |

---

## 11. Database Justification

StudyRaid requires a database because most of its product value depends on persistent, user-specific, relational, and historical data.

The database is needed for:

- User accounts and authentication.
- User-owned modules, tasks, and deadlines.
- Focus session history and interruptions.
- XP, level, streak, and achievement progress.
- Raid boss state and damage events.
- Group membership and cooperative raid progress.
- Analytics aggregation over historical study records.
- Personalised insight generation from stored behaviour.

Without a database, the app would lose tasks, progress, study history, and raid state between sessions. Local-only storage would also make cooperative raids, cross-device access, and user-specific analytics difficult.

Supabase is suitable because it provides authentication, PostgreSQL storage, row-level security, and realtime subscriptions in one stack.

---

## 12. Proposed Data Model

```mermaid
erDiagram
    USERS ||--o{ MODULES : owns
    USERS ||--o{ TASKS : creates
    USERS ||--o{ FOCUS_SESSIONS : completes
    USERS ||--o{ USER_PROGRESS : has
    USERS ||--o{ GROUP_MEMBERS : joins
    MODULES ||--o{ TASKS : contains
    MODULES ||--o{ FOCUS_SESSIONS : tags
    TASKS ||--o{ FOCUS_SESSIONS : linked_to
    FOCUS_SESSIONS ||--o{ INTERRUPTIONS : records
    FOCUS_SESSIONS ||--o{ RAID_DAMAGE_EVENTS : produces
    RAID_GROUPS ||--o{ GROUP_MEMBERS : has
    RAID_GROUPS ||--o{ RAIDS : hosts
    RAIDS ||--o{ RAID_DAMAGE_EVENTS : receives
    BOSSES ||--o{ RAIDS : template_for

    USERS {
        uuid id PK
        text email
        text display_name
        timestamptz created_at
    }

    MODULES {
        uuid id PK
        uuid user_id FK
        text code
        text name
        text color
        timestamptz created_at
        timestamptz updated_at
    }

    TASKS {
        uuid id PK
        uuid user_id FK
        uuid module_id FK
        text title
        text description
        text status
        text priority
        int estimated_minutes
        timestamptz due_at
        timestamptz completed_at
        timestamptz created_at
        timestamptz updated_at
    }

    FOCUS_SESSIONS {
        uuid id PK
        uuid user_id FK
        uuid task_id FK
        uuid module_id FK
        int planned_minutes
        int focused_minutes
        int interruption_count
        int total_interruption_seconds
        text status
        text validity_status
        boolean rewards_processed
        timestamptz started_at
        timestamptz ended_at
        timestamptz created_at
    }

    INTERRUPTIONS {
        uuid id PK
        uuid session_id FK
        timestamptz started_at
        timestamptz ended_at
        int duration_seconds
    }

    USER_PROGRESS {
        uuid user_id PK
        int xp
        int level
        int current_streak
        int total_focus_minutes
        int total_sessions
        date last_study_date
        timestamptz updated_at
    }

    RAID_GROUPS {
        uuid id PK
        text name
        text invite_code
        uuid created_by FK
        timestamptz created_at
    }

    GROUP_MEMBERS {
        uuid group_id FK
        uuid user_id FK
        text role
        timestamptz joined_at
    }

    BOSSES {
        uuid id PK
        text name
        int max_hp
        text difficulty
    }

    RAIDS {
        uuid id PK
        uuid group_id FK
        uuid boss_id FK
        int max_hp
        int current_hp
        text status
        timestamptz started_at
        timestamptz ended_at
        timestamptz updated_at
    }

    RAID_DAMAGE_EVENTS {
        uuid id PK
        uuid raid_id FK
        uuid user_id FK
        uuid session_id FK
        int damage
        text idempotency_key
        timestamptz created_at
    }
```

Important implementation notes:

- `rewards_processed` prevents duplicate XP, streak, or raid damage from the same focus session.
- `RAID_DAMAGE_EVENTS` stores the history of raid contributions instead of only storing the latest boss HP.
- `idempotency_key` can help prevent duplicate damage events from repeated requests.
- `total_interruption_seconds` and `interruption_count` make analytics easier without recalculating every interruption record each time.
- `updated_at` fields help with debugging, syncing, and showing recent changes.

---

## 13. User Flow

```mermaid
flowchart TD
    A["Open StudyRaid"] --> B{"Logged in?"}
    B -->|No| C["Register or log in with Supabase Auth"]
    B -->|Yes| D["View dashboard"]
    C --> D
    D --> E["Review upcoming tasks and recommended task"]
    E --> F["Start focus session"]
    F --> G{"User leaves app?"}
    G -->|Yes| H["Record interruption"]
    H --> I["Apply session penalty rules"]
    G -->|No| J["Continue timer"]
    I --> K["Complete or cancel session"]
    J --> K
    K --> L{"Session valid?"}
    L -->|No| M["Save session without rewards"]
    L -->|Yes| N["Save session and process rewards"]
    N --> O["Award XP and update streak"]
    O --> P["Calculate raid damage"]
    P --> Q["Update solo or group boss HP"]
    Q --> R["Update analytics and insights"]
    M --> R
    R --> D
```

---

## 14. System Architecture

```mermaid
flowchart LR
    subgraph Mobile["Expo React Native App"]
        UI["Screens and Components"]
        State["Client State and Hooks"]
        Timer["Focus Timer and AppState Detection"]
        Charts["Analytics Charts"]
    end

    subgraph Services["Application Services"]
        TaskService["Task Service"]
        SessionService["Focus Session Service"]
        RaidService["Raid and Progression Service"]
        AnalyticsService["Analytics and Insights Service"]
    end

    subgraph Supabase["Supabase"]
        Auth["Supabase Auth"]
        DB["PostgreSQL Database"]
        RLS["Row Level Security"]
        Realtime["Realtime Channels"]
        RPC["Database Functions / RPC"]
    end

    UI --> State
    State --> TaskService
    State --> SessionService
    State --> RaidService
    State --> AnalyticsService
    Timer --> SessionService
    Charts --> AnalyticsService

    TaskService --> DB
    SessionService --> DB
    RaidService --> DB
    AnalyticsService --> DB
    RaidService --> RPC
    UI --> Auth
    DB --> RLS
    RaidService <--> Realtime
```

Architecture explanation:

- The mobile app handles screens, user interaction, timer state, and chart display.
- Service modules contain business logic such as recommendation scoring, session processing, damage calculation, and analytics preparation.
- Supabase handles authentication, persistent storage, row-level security, and realtime updates.
- Database functions or RPC calls may be used for atomic reward and raid updates.

---

## 15. Design Principles

### Student-first simplicity

The app should make the next useful action obvious. The dashboard should prioritise upcoming work, recommended tasks, active raid progress, and recent study activity.

### Motivation without fake productivity

Rewards should be tied to actual focused study, not merely opening the app. Distraction detection and session validation help prevent the gamification system from becoming disconnected from real effort.

### Data should explain, not overwhelm

Analytics should help students answer practical questions: What did I study? Which module is taking the most time? Am I improving? What should I change?

### Privacy by default

Each user should only access their own private study data unless they intentionally join a group raid. Supabase Row Level Security should enforce user-level data boundaries.

### Incremental complexity

The system should be built in layers: authentication and tasks first, then focus sessions, then progression, then cooperative raids, then advanced analytics and insights.

---

## 16. Design Patterns and Decisions

### Layered architecture

StudyRaid separates UI components, client state, service logic, and database access.

Decision:

- Use screens and components for presentation.
- Use service modules for task, session, raid, progression, and analytics logic.
- Use Supabase client modules for backend communication.

Rationale:

- Improves maintainability.
- Makes business logic easier to test.
- Prevents screens from becoming too large.
- Supports future feature growth.

### Repository-style data access

Database operations should be wrapped in functions such as:

```text
createTask()
getUserTasks()
saveFocusSession()
applyRaidDamage()
getWeeklyAnalytics()
```

Rationale:

- Reduces duplicate Supabase query code.
- Makes error handling more consistent.
- Makes integration tests easier to write.
- Keeps database access separate from UI logic.

### Single source of truth for formulas

XP, streak, recommendation, and damage formulas should live in dedicated utility modules.

Rationale:

- Prevents inconsistent reward calculations.
- Allows formulas to be unit-tested.
- Makes balancing easier before final submission.

### Realtime sync only where needed

Supabase Realtime should be used for active group raid boss HP and contribution updates, not for every screen.

Rationale:

- Keeps complexity controlled.
- Reduces unnecessary subscriptions.
- Matches the feature where live collaboration matters most.

### Atomic updates for rewards and raid damage

When a focus session is completed, related updates should be handled carefully to avoid inconsistent state.

The app should:

1. Save the completed focus session.
2. Check that rewards have not already been processed.
3. Calculate XP and raid damage.
4. Insert a raid damage event.
5. Update boss HP.
6. Update user progress.
7. Mark the session as rewards processed.

Where possible, these updates should be handled using a Supabase RPC function or database transaction so that partial updates do not occur.

Rationale:

- Prevents duplicate rewards.
- Prevents boss HP from being overwritten during concurrent updates.
- Makes the system more reliable when multiple group members contribute at similar times.

---

## 17. Non-Functional Requirements

### Usability

- A new user should be able to register, create a task, and start a focus session without reading documentation.
- Core flows should require minimal navigation.
- Error messages should be understandable to students.
- Empty states should guide the user instead of showing blank screens.

### Reliability

- Focus sessions should not be lost if the app is backgrounded briefly.
- Database writes for sessions and rewards should avoid duplicate XP or duplicate damage.
- Realtime raid updates should recover after temporary connection loss.
- Session completion should not result in partial reward updates.

### Security

- User data should be protected using Supabase Auth and Row Level Security.
- Users should not be able to query, modify, or delete another user's private tasks or sessions.
- Group raid access should be limited to group members.
- Invite codes should not expose private user data.
- Environment variables and API keys should not be committed to GitHub.

### Performance

- Dashboard data should load quickly for typical student workloads.
- Analytics queries should be scoped by date range to avoid loading excessive history.
- Realtime subscriptions should be limited to active group raids.
- Charts should aggregate data before rendering where possible.

### Maintainability

- Code should follow a consistent folder structure.
- Business logic should be unit-testable.
- Major design decisions should be documented in the README or decision logs.
- Pull requests should include descriptions, screenshots where relevant, and testing evidence.

---

## 18. Milestones and Delivery Plan

### Milestone 1: Ideation and Technical Proof of Concept

**Target period:** 19 May to 1 June

Deliverables:

- GitHub repository setup.
- GitHub issues, labels, assignees, and Milestone 1 tracking.
- Base Expo project setup.
- Supabase project setup.
- Supabase Auth login and registration proof of concept.
- Basic task creation and retrieval from Supabase.
- Simple dashboard showing database-backed tasks.
- Initial README with motivation, features, scope, architecture, database plan, and timeline.

Success criteria:

- A user can register, log in, create a task, save it to Supabase, and retrieve it after logging in again.
- The app demonstrates an integrated frontend, backend, authentication, and database flow.

---

### Milestone 2: Core Productivity Prototype

**Target period:** 2 June to 29 June

Deliverables:

- Full task manager with editing, deletion, module tagging, deadlines, priorities, and estimated durations.
- Task recommendation logic.
- Focus session timer.
- Basic AppState distraction detection.
- Completed focus sessions stored in Supabase.
- Dashboard with upcoming deadlines and recent sessions.
- Basic analytics for total study time and module breakdown.
- Automated tests for task logic, recommendation logic, and core service flows.

Success criteria:

- A user can manage academic tasks and complete focus sessions linked to those tasks.
- The app can show basic study progress using stored session data.
- Recommendation, XP, and damage formulas have unit tests.

---

### Milestone 3: Gamification, Social Raids, and Insights

**Target period:** 30 June to 27 July

Deliverables:

- Dungeon raid boss system.
- Focus-session-to-damage calculation.
- XP, level, streak, and achievement logic.
- Cooperative raid groups.
- Supabase Realtime boss HP sync.
- Full analytics dashboard with trends, module breakdown, focus consistency, and task completion.
- Personalised study insights.
- Broader automated testing for gamification, realtime, analytics, and system flows.

Success criteria:

- Completed study sessions produce visible game and progress outcomes.
- Group members can contribute to shared raid progress.
- Users can review meaningful analytics and insights.

---

### Splashdown: User Testing, Polish, and Final Documentation

**Target period:** 28 July to 26 August

Deliverables:

- User testing with student participants.
- Bug fixing and UI refinement.
- Final README of at least 30 pages equivalent.
- Updated diagrams, test evidence, screenshots, and design decisions.
- Project video, poster, and final demo preparation.

Success criteria:

- The final app supports the main Apollo feature set.
- The documentation provides software engineering evidence across planning, design, implementation, testing, and refinement.
- User testing findings and refinements are clearly documented.

---

## 19. Detailed Timeline

| Period | Main Focus | Planned Work |
| --- | --- | --- |
| 11 May - 18 May | Liftoff preparation | Confirm project idea, team direction, feature scope, and poster/video materials |
| 19 May - 1 June | Milestone 1: Ideation | Set up GitHub, Expo, Supabase, authentication proof of concept, and basic task database flow |
| 2 June - 8 June | Task planner | Implement modules, task CRUD, task filters, deadline display, and dashboard task list |
| 9 June - 15 June | Recommendation engine | Build task scoring logic, recommendation card, empty states, and unit tests |
| 16 June - 22 June | Focus sessions | Implement timer, AppState interruption detection, session saving, and session summary |
| 23 June - 29 June | Milestone 2 polish | Add basic analytics, fix bugs, write tests, update README and diagrams |
| 30 June - 6 July | Gamification | Implement XP, levels, streaks, solo raid boss, and damage formula |
| 7 July - 13 July | Raid persistence | Store raid state, damage events, and progression history in Supabase |
| 14 July - 20 July | Cooperative raids | Implement group creation, invite codes, group membership, and contribution history |
| 21 July - 27 July | Realtime and insights | Add Supabase Realtime sync, full analytics dashboard, and rule-based insights |
| 28 July - 10 August | User testing and refinement | Conduct user testing, collect feedback, fix usability issues, improve UI |
| 11 August - 26 August | Splashdown preparation | Final README, testing evidence, screenshots, poster, video, demo, and final polish |

---

## 20. GitHub and Project Management Requirements

To meet Apollo expectations, the project should use:

- GitHub repository for source control.
- Feature branches for non-trivial changes.
- Pull requests for merging completed work.
- GitHub issues for tasks and bugs.
- Monthly or milestone-based GitHub milestones.
- Labels such as `feature`, `bug`, `documentation`, `testing`, `design`, `frontend`, `backend`, `database`, and `priority-high`.
- Assignees for each issue.
- Meaningful commit messages.
- Pull request descriptions that include summary, screenshots where relevant, and testing evidence.

Suggested branch naming:

```text
feature/auth-flow
feature/task-manager
feature/focus-session
feature/raid-system
feature/analytics-dashboard
fix/session-recovery
docs/readme-architecture
test/recommendation-engine
```

Suggested milestones:

- Milestone 1: Ideation and Proof of Concept
- Milestone 2: Core Productivity Prototype
- Milestone 3: Extension and Gamification
- Splashdown: Refinement and Final Submission

---

## 21. Testing Strategy

StudyRaid should use multi-level testing with automation and user testing.

### Unit Testing

Unit tests should cover pure logic that can be tested without the UI or database.

Test targets:

- Task recommendation scoring.
- Deadline urgency calculation.
- XP calculation.
- Level thresholds.
- Streak update rules.
- Damage calculation.
- Analytics aggregation helpers.
- Insight generation rules.

Example test cases:

- A task due tomorrow outranks a task due next week when priority is equal.
- A completed task is excluded from recommendations.
- A 45-minute uninterrupted session produces more damage than a 45-minute interrupted session.
- XP crossing a threshold increases the user's level.
- Consecutive study dates increase the streak.
- Insights are not generated when insufficient data exists.

### Integration Testing

Integration tests should verify that the app and Supabase work together correctly.

Test targets:

- Authentication flow.
- Task creation and retrieval.
- Focus session saving.
- Session-to-XP update.
- Session-to-raid damage update.
- Group raid membership and contribution.
- Row Level Security behaviour.

Example test cases:

- A logged-in user can create and retrieve their own tasks.
- User A cannot access User B's tasks.
- Completing a valid session creates a session record and updates progress.
- Group raid damage updates the correct raid record.
- Duplicate session reward processing does not award XP twice.

### System Testing

System testing should cover complete user flows from the user's perspective.

Core system flows:

- Register -> log in -> create module -> create task -> view dashboard.
- Create task -> start focus session -> complete session -> gain XP.
- Complete focus session -> deal boss damage -> view raid result.
- Join group raid -> complete session -> see shared boss HP update.
- Study for a week -> view analytics and insights.

### User Testing

User testing should be conducted with students who match the target audience.

Plan:

- Recruit 5 to 8 student testers.
- Ask testers to complete common flows without guidance.
- Observe confusion points, time taken, errors, and feature usefulness.
- Collect feedback on motivation, clarity, and usability.
- Prioritise refinements before Splashdown.

Suggested user testing tasks:

- Create two modules and three tasks.
- Decide what to study using the recommendation card.
- Start and complete a focus session.
- Interpret the analytics dashboard.
- Join or view a group raid.

Metrics:

- Task completion rate.
- Time taken to complete onboarding and task creation.
- Number of navigation errors.
- User rating for motivation and clarity.
- User rating for recommendation usefulness.
- Qualitative feedback on whether gamification feels useful or distracting.

---

## 22. Coding Standard

The codebase should follow a clear and consistent coding standard.

Expected practices:

- Use TypeScript where possible.
- Use meaningful names for variables, functions, components, and files.
- Keep screens focused on layout and user interaction.
- Place reusable UI elements in a components folder.
- Place business logic in services or utilities.
- Avoid duplicating Supabase queries across screens.
- Keep functions small enough to understand and test.
- Add comments only where logic is non-obvious.
- Use consistent formatting with Prettier or the project's formatter.
- Keep environment variables out of source control.

Suggested folder structure:

```text
src/
  app/
  components/
  screens/
  services/
    tasks/
    sessions/
    raids/
    analytics/
    auth/
  hooks/
  lib/
    supabase.ts
  utils/
    recommendation.ts
    progression.ts
    damage.ts
    insights.ts
    dates.ts
  types/
  tests/
```

---

## 23. Documentation Plan

The final README should target at least 30 pages equivalent for Apollo 11. It should document both the product and software engineering evidence.

Recommended README sections:

- Project overview.
- Motivation and problem statement.
- Target users and user stories.
- Feature list with complexity justification.
- MVP scope and final Apollo scope.
- Setup instructions.
- Tech stack.
- Database justification.
- ER diagram.
- System architecture diagram.
- User flow diagrams.
- Design principles.
- Design patterns and decisions.
- Implementation details by feature.
- Testing strategy.
- Test case tables and results.
- User testing plan and findings.
- GitHub workflow evidence.
- Milestone progress.
- Known limitations.
- Future work.
- Team contributions.

Evidence to collect during development:

- Screenshots of GitHub issues, milestones, labels, and pull requests.
- Screenshots or exports of diagrams.
- Screenshots of test results.
- Screenshots of working features.
- User testing notes and feedback summaries.
- Design decision records.
- Bug reports and fixes.

---

## 24. Risks and Mitigations

| Risk | Impact | Mitigation |
| --- | --- | --- |
| Scope becomes too large for two developers | High | Build in priority order and keep cooperative raids and AI-assisted wording as later-stage features |
| Realtime group raids are harder than expected | High | Build solo raids first, then group membership, then realtime sync |
| AppState behaviour differs across devices | Medium | Test on Expo Go and document platform limitations |
| Analytics cannot be meaningful without enough data | Medium | Use deterministic summaries first and add insights only when enough history exists |
| Gamification distracts from productivity | Medium | Keep rewards tied to valid focus sessions and practical analytics |
| Supabase RLS is misconfigured | High | Write integration tests and manually verify cross-user access restrictions |
| Duplicate reward processing occurs | High | Use `rewards_processed`, idempotency keys, and transaction-style updates |
| Timeline pressure near Splashdown | High | Prioritise core flows early and reserve final weeks for testing, documentation, and polish |
| External AI integration becomes unreliable or too time-consuming | Medium | Use rule-based insights as the primary implementation and AI only as an extension |

---

## 25. Open Questions

These decisions should be confirmed during early implementation:

1. Should interrupted sessions be paused, penalised, or invalidated?
2. Should users be allowed to manually edit completed focus sessions?
3. Should XP be awarded for task completion, focus sessions, or both?
4. Should streaks require any study session, or a minimum number of focused minutes?
5. Should group raids be invite-code based or manually managed through usernames or emails?
6. Resolved: AI insights use a hybrid approach with deterministic evidence extraction and a real external Gemini API call.
7. Resolved: the MVP begins with two supporting records, with confidence increasing when three or more records support the pattern.
8. Should solo raids and group raids use the same boss and damage formulas?
9. Should inactive group members affect raid difficulty?

---

## 26. Apollo Requirement Coverage

| Apollo Requirement Area | StudyRaid Evidence |
| --- | --- |
| Features | Seven complex features: planner, recommendation engine, focus sessions, dungeon raids, progression, cooperative raids, analytics and insights |
| Database | Supabase Auth, PostgreSQL tables, relational data model, RLS, realtime sync |
| Planning | GitHub issues, labels, assignees, milestone tracking, milestone-based delivery plan |
| Version Control | Branches, pull requests, meaningful commits, code review |
| Design | ER diagram, user flow, architecture diagram, design principles, design patterns, design decisions |
| Implementation | Folder organisation, coding standard, reusable services, code-level comments where needed |
| Testing | Unit, integration, system, and user testing with automation where appropriate |
| Documentation | README plan targeting 30+ pages equivalent with SE evidence across all stages |

---

## 27. Definition of Done

The StudyRaid Apollo version is considered complete when:

- A user can register, log in, create modules and tasks, and view recommended work.
- A user can complete focus sessions with interruption handling.
- Completed sessions persist and update XP, streaks, and progression.
- Completed sessions can deal damage to solo or group raid bosses.
- Group raid state updates correctly for members.
- Analytics show meaningful study summaries from stored data.
- Personalised insights are generated from task and session history.
- Duplicate XP and duplicate raid damage are prevented.
- Automated tests cover core business logic and important integration flows.
- User testing has been conducted and documented.
- The README includes detailed feature explanations, diagrams, testing evidence, design decisions, and development process evidence.
