# StudyRaid Milestone 2 Testing Plan

This document records the test strategy for StudyRaid's Apollo / Artemis testing requirement: multi-level automated testing, user testing, and proper test case design.

## Test Strategy

StudyRaid uses four testing levels:

| Level | Purpose | Current Method |
| --- | --- | --- |
| Unit testing | Verify isolated formulas and data aggregation logic | TypeScript tests for `src/utils/` and the server-side Study Oracle evidence engine |
| Integration testing | Verify modules work together across service boundaries | Mock Supabase tests for `raidService.ts` |
| System testing | Verify the complete core product loop | Automated plan-to-analytics flow |
| User testing | Verify usability with target students | Manual cognitive walkthrough protocol |

Test cases were designed using:

- Positive and negative cases.
- Boundary value analysis for XP thresholds, streak dates, deadlines, and focus duration.
- Black-box flow testing from a student user's perspective.
- White-box testing of ranking, combat, analytics, and persistence logic.

## Automated Commands

```bash
npm run typecheck
npm test
```

`npm test` compiles the automated tests with `tsconfig.test.json` and runs `build/tests/tests/runTests.js`.

## Automated Test Case Summary

| ID | Level | Feature | Objective | Expected Result | File |
| --- | --- | --- | --- | --- | --- |
| UT-01 | Unit | Smart Task Planner | Rank overdue work before future work | Overdue task appears first | `tests/unit/taskRanking.test.ts` |
| UT-02 | Unit | Smart Task Planner | Exclude completed tasks from recommendation | Pending task is recommended | `tests/unit/taskRanking.test.ts` |
| UT-03 | Unit | Smart Task Planner | Apply priority, duration, and reschedule scoring | Urgent short rescheduled task scores higher | `tests/unit/taskRanking.test.ts` |
| UT-04 | Unit | Raid Combat | Generate harder bosses for urgent near-deadline work | Urgent boss HP is greater than low-priority boss HP | `tests/unit/raid.test.ts` |
| UT-05 | Unit | Raid Combat | Penalise interruptions | Interrupted raid deals less damage | `tests/unit/raid.test.ts` |
| UT-06 | Unit | Raid Combat | Build raid result | Result includes task link, damage, boss result, and XP | `tests/unit/raid.test.ts` |
| UT-07 | Unit | Progression | Validate XP thresholds | Level increases every 100 XP | `tests/unit/progression.test.ts` |
| UT-08 | Unit | Progression | Prevent same-day streak inflation | Current streak remains unchanged | `tests/unit/progression.test.ts` |
| UT-09 | Unit | Progression | Validate consecutive and gap streaks | Consecutive day increments, gap resets | `tests/unit/progression.test.ts` |
| UT-10 | Unit | Analytics | Support old and new focus rows | Minutes fall back correctly | `tests/unit/analytics.test.ts` |
| UT-11 | Unit | Analytics | Attribute module effort | Session module or linked task module is used | `tests/unit/analytics.test.ts` |
| UT-12 | Unit | Analytics | Aggregate dashboard metrics | Weekly trend, completion, and interruption values are correct | `tests/unit/analytics.test.ts` |
| UT-13 | Unit | Study Oracle | Enforce minimum history | One session does not produce an inferred pattern | `tests/unit/studyOracle.test.ts` |
| UT-14 | Unit | Study Oracle | Detect small-sample patterns | Two or three sessions produce supported focus, balance, and interruption evidence | `tests/unit/studyOracle.test.ts` |
| UT-15 | Unit | Study Oracle | Preserve planner boundary | Module workload pressure is described without exposing or selecting an individual task | `tests/unit/studyOracle.test.ts` |
| UT-16 | Unit | Study Oracle | Validate AI output | Unknown evidence and competing task recommendations are rejected | `tests/unit/studyOracle.test.ts` |
| UT-17 | Unit | Study Oracle | Invalidate stale cache | Changed task or session evidence produces a different source signature | `tests/unit/studyOracle.test.ts` |
| IT-01 | Integration | Authoritative Raid RPC | Save completed raid | Client calls `complete_solo_raid` without sending damage or XP | `tests/integration/raidService.test.ts` |
| IT-02 | Integration | Idempotent Retry | Retry the same completion | The stable completion key is reused | `tests/integration/raidService.test.ts` |
| IT-03 | Integration | Migration Warning | Handle missing authoritative RPC | Human-readable migration guidance is returned | `tests/integration/raidService.test.ts` |
| ST-01 | System | Core Loop | Plan, raid, persist, and analyse | Task recommendation, raid result, progress, and analytics all connect | `tests/system/coreLoop.test.ts` |
| DB-01 | SQL integration | Cooperative MVP | Validate friendships, parties, contribution idempotency, owner transfer on leave, owner-only deletion, RLS, and private friends progression ranking | All assertions complete and the transaction rolls back | `supabase/tests/cooperative_raids.sql` |

## Cooperative Raid Database and Realtime Testing

The repository's TypeScript runner cannot emulate PostgreSQL row locks, RLS, transactions, or WebSocket delivery. Run `supabase/tests/cooperative_raids.sql` against a disposable local/test Supabase database after applying `supabase/schema.sql` and every file in `supabase/migrations/` in timestamp order.

Use two authenticated clients to verify the remaining live behaviours:

1. Open the same group raid on both clients.
2. Complete a party-associated focus session on client A, then repeat with a 15-minute timer ended after at least one minute.
3. Confirm client A uses the RPC response immediately.
4. Confirm client B refetches updated HP and rankings after Realtime events.
5. Background and restore client B; confirm it refetches the authoritative row.
6. Retry the same focus-session contribution and confirm damage is not duplicated.

The SQL suite includes a persisted five-minute attempt whose planned duration is 15 minutes and whose `completed` flag is false. It must still deal 60 party damage, proving that actual focused time—not full timer completion—controls eligibility after the one-minute minimum.

Full setup and seed instructions are in `docs/COOPERATIVE_RAIDS.md`.

## Study Oracle Edge Function Testing

`tests/unit/studyOracle.test.ts` validates the deterministic evidence engine and the semantic guardrails around Gemini output without requiring a network call. A deployed integration check additionally requires the `study_insight_reports` migration, a Gemini key stored in Supabase secrets, and an authenticated test user. The live check should confirm automatic generation, cache reuse, source-signature invalidation, user-isolated RLS, and graceful use of an older cached report during provider failure. Full setup is documented in `docs/STUDY_ORACLE.md`.

## User Testing Protocol

Participants: students who manage module deadlines and study sessions.

Method: moderated cognitive walkthrough. The tester is asked to think aloud while completing tasks. The observer records completion, confusion points, bugs, and comments.

| ID | User Task | Observation Focus | Success Criteria |
| --- | --- | --- | --- |
| UAT-01 | Register or log in | Authentication clarity | User reaches dashboard without developer help |
| UAT-02 | Create three tasks | Form discoverability and validation | User creates tasks with module, deadline, duration, and priority |
| UAT-03 | Identify the recommended task | Recommendation transparency | User can explain why the task is urgent |
| UAT-04 | Start a raid from the recommended task | Flow continuity | User starts a task-linked raid |
| UAT-05 | Background and resume the app | Distraction feedback | User understands interruption message and count |
| UAT-06 | End the raid and read result | Feedback clarity | User understands damage, XP, and progress |
| UAT-07 | Review analytics | Reflection usefulness | User identifies study time, module effort, and interruption insight |
| UAT-08 | Choose Solo Raid from Focus | Raid-mode clarity | User reaches the normal task and duration setup without party context |
| UAT-09 | Create/open a party from Focus | Party discoverability | User finds party creation, invitations, members, and shared boss without a separate Parties tab |
| UAT-10 | Start Party Focus | Shared-raid clarity | User understands that completing the timer contributes once to the selected shared boss |
| UAT-11 | Leave or delete a party | Lifecycle clarity | A member can leave; only the owner sees permanent deletion and understands its warning |
| UAT-12 | End Party Focus early on Expo web | Cross-platform interaction | An in-page confirmation appears and End Party Focus reaches the cooperative result screen |
| UAT-13 | Open Friends after gaining XP | Progression ranking | Leaderboards shows only the user and accepted friends, ordered by level and total XP |
| UAT-14 | Finish Party Focus and choose Back to Party | Cooperative navigation | The same party reopens with refreshed boss HP, contribution feed, and raid ranking |
| UAT-15 | Finish Party Focus and start another | Cooperative continuity | Another Party Focus setup opens for the same active shared boss instead of Solo Raid |

Feedback fields to record:

- Participant profile.
- Task completion status.
- Time taken.
- Confusion points.
- Bugs encountered.
- Severity.
- Suggested improvement.
- Follow-up action taken.
