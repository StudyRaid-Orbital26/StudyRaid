# StudyRaid Milestone 2 Testing Plan

This document records the test strategy for StudyRaid's Apollo / Artemis testing requirement: multi-level automated testing, user testing, and proper test case design.

## Test Strategy

StudyRaid uses four testing levels:

| Level | Purpose | Current Method |
| --- | --- | --- |
| Unit testing | Verify isolated formulas and data aggregation logic | TypeScript tests for `src/utils/` |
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
| IT-01 | Integration | Raid Persistence | Save completed raid | Focus, raid, and progress records are written | `tests/integration/raidService.test.ts` |
| IT-02 | Integration | Schema Fallback | Handle older focus-session schema | Legacy fallback insert is attempted | `tests/integration/raidService.test.ts` |
| IT-03 | Integration | Schema Warning | Handle missing raid/progress schema | Human-readable schema warning is returned | `tests/integration/raidService.test.ts` |
| ST-01 | System | Core Loop | Plan, raid, persist, and analyse | Task recommendation, raid result, progress, and analytics all connect | `tests/system/coreLoop.test.ts` |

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

Feedback fields to record:

- Participant profile.
- Task completion status.
- Time taken.
- Confusion points.
- Bugs encountered.
- Severity.
- Suggested improvement.
- Follow-up action taken.
