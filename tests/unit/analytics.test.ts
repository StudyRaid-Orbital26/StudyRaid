import { makeFocusSession, makeTask } from "../helpers/factories";
import { deepEqual, equal, test } from "../testRunner";
import {
  buildProductivityAnalytics,
  calculateInterruptionInsights,
  getSessionMinutes,
  groupSessionsByModule
} from "../../src/utils/analytics";

const now = new Date("2026-06-25T12:00:00.000Z");

test("unit/analytics prefers actual minutes and falls back to legacy duration seconds", () => {
  equal(getSessionMinutes(makeFocusSession({ actual_minutes: 32, duration_seconds: 1200 })), 32);
  equal(getSessionMinutes(makeFocusSession({ actual_minutes: null, duration_seconds: 1500 })), 25);
});

test("unit/analytics groups modules through session module or linked task fallback", () => {
  const tasks = [makeTask({ id: "task-1", module_code: "CS2040" })];
  const sessions = [
    makeFocusSession({ id: "direct", module_code: "MA1521", actual_minutes: 20 }),
    makeFocusSession({ id: "fallback", module_code: null, task_id: "task-1", actual_minutes: 30 })
  ];

  deepEqual(groupSessionsByModule(sessions, tasks), [
    { moduleCode: "CS2040", minutes: 30 },
    { moduleCode: "MA1521", minutes: 20 }
  ]);
});

test("unit/analytics calculates weekly trend, completion, and interruption insights", () => {
  const tasks = [
    makeTask({ id: "done", status: "completed", completed_at: "2026-06-24T12:00:00.000Z" }),
    makeTask({ id: "late", status: "pending", deadline_at: "2026-06-21T12:00:00.000Z" })
  ];
  const sessions = [
    makeFocusSession({ id: "clean", started_at: "2026-06-23T10:00:00.000Z", actual_minutes: 25, interruption_count: 0 }),
    makeFocusSession({
      id: "legacy",
      started_at: "2026-06-24T10:00:00.000Z",
      actual_minutes: null,
      duration_seconds: 900,
      interruption_count: null,
      interrupted: true
    })
  ];

  const analytics = buildProductivityAnalytics(tasks, sessions, now);
  const interruptionInsights = calculateInterruptionInsights(sessions, tasks);

  equal(analytics.totals.weekMinutes, 40);
  equal(analytics.taskCompletion.completed, 1);
  equal(analytics.taskCompletion.overdue, 1);
  equal(analytics.weeklyTrend.find((day) => day.label === "Tue")?.minutes, 25);
  equal(interruptionInsights.totalInterruptions, 1);
  equal(interruptionInsights.zeroInterruptionRate, 50);
});
