import type { FocusSession } from "../../src/types/focusSession";
import type { RaidResult, UserProgress } from "../../src/types/raid";
import type { Task } from "../../src/types/task";

export function makeTask(overrides: Partial<Task> = {}): Task {
  return {
    id: "task-1",
    user_id: "user-1",
    title: "Finish tutorial",
    module_code: "CS2030",
    deadline_at: "2026-06-30T15:59:00.000Z",
    estimated_minutes: 90,
    priority: "medium",
    status: "pending",
    created_at: "2026-06-20T00:00:00.000Z",
    completed_at: null,
    rescheduled_count: 0,
    ...overrides
  };
}

export function makeFocusSession(overrides: Partial<FocusSession> = {}): FocusSession {
  return {
    id: "session-1",
    user_id: "user-1",
    task_id: "task-1",
    module_code: "CS2030",
    started_at: "2026-06-23T10:00:00.000Z",
    ended_at: "2026-06-23T10:25:00.000Z",
    planned_minutes: 25,
    actual_minutes: 25,
    completed: true,
    interruption_count: 0,
    duration_seconds: 1500,
    interrupted: false,
    created_at: "2026-06-23T10:25:00.000Z",
    ...overrides
  };
}

export function makeRaidResult(overrides: Partial<RaidResult> = {}): RaidResult {
  return {
    completionKey: "11111111-1111-4111-8111-111111111111",
    intendedGroupRaidId: null,
    taskId: "task-1",
    taskTitle: "Finish tutorial",
    moduleCode: "CS2030",
    durationMinutes: 25,
    focusedSeconds: 1500,
    uninterruptedSeconds: 1500,
    interruptions: 0,
    damageDealt: 300,
    bossName: "Deadline Goblin",
    bossMaxHp: 300,
    bossRemainingHp: 0,
    bossDefeated: true,
    xpGained: 55,
    comboMultiplier: 1,
    startedAt: "2026-06-23T10:00:00.000Z",
    endedAt: "2026-06-23T10:25:00.000Z",
    ...overrides
  };
}

export function makeUserProgress(overrides: Partial<UserProgress> = {}): UserProgress {
  return {
    user_id: "user-1",
    total_xp: 45,
    level: 1,
    current_streak: 1,
    longest_streak: 1,
    last_study_date: "2026-06-22",
    updated_at: "2026-06-22T10:00:00.000Z",
    ...overrides
  };
}
