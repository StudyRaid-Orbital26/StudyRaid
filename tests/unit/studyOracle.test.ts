import {
  buildStudyOracleEvidence,
  buildStudyOraclePrompt,
  createReadyReport,
  createSourceSignature,
  validateModelInsights,
  type OracleFocusSessionRow,
  type OracleTaskRow
} from "../../supabase/functions/_shared/studyOracle";
import { assert, equal, test } from "../testRunner";

const now = new Date("2026-07-20T12:00:00.000Z");

test("unit/studyOracle waits for two records before inferring a focus pattern", () => {
  const evidence = buildStudyOracleEvidence({
    tasks: [],
    sessions: [makeSession({ id: "only-one" })],
    now,
    timezoneOffsetMinutes: -480
  });

  equal(evidence.length, 0);
});

test("unit/studyOracle derives verified patterns from two or three sessions", () => {
  const sessions = [
    makeSession({ id: "night-1", started_at: "2026-07-20T13:00:00.000Z", actual_minutes: 30 }),
    makeSession({ id: "night-2", started_at: "2026-07-20T14:00:00.000Z", actual_minutes: 45 }),
    makeSession({ id: "night-3", started_at: "2026-07-20T15:00:00.000Z", actual_minutes: 35, interruption_count: 1 })
  ];
  const evidence = buildStudyOracleEvidence({
    tasks: [],
    sessions,
    now,
    timezoneOffsetMinutes: -480
  });

  assert(evidence.some((item) => item.id === "focus-period-night"), "Expected a night focus-period fact.");
  assert(evidence.some((item) => item.id === "module-balance-cs2030"), "Expected a module-balance fact.");
  assert(evidence.some((item) => item.id === "interruption-pattern"), "Expected an interruption fact.");
});

test("unit/studyOracle reports module workload risk without selecting an individual task", () => {
  const tasks = [
    makeTask({ id: "late", deadline_at: "2026-07-18T12:00:00.000Z", status: "overdue" }),
    makeTask({ id: "soon", deadline_at: "2026-07-22T12:00:00.000Z", priority: "high" })
  ];
  const evidence = buildStudyOracleEvidence({ tasks, sessions: [], now });
  const workload = evidence.find((item) => item.category === "workload_pattern");

  assert(workload, "Expected module workload evidence.");
  assert(workload.statement.includes("BT2102"), "Expected the module code in evidence.");
  assert(!workload.statement.includes("late") && !workload.statement.includes("soon"), "Task titles or IDs must not leak.");
});

test("unit/studyOracle validates evidence references and blocks competing task recommendations", () => {
  const evidence = [{
    id: "interruption-pattern",
    category: "interruptions" as const,
    tone: "positive" as const,
    statement: "100% of 2 recent sessions were interruption-free, averaging 0 interruptions per session.",
    confidence: "medium" as const
  }];
  const valid = validateModelInsights({
    insights: [{
      category: "interruptions",
      tone: "positive",
      title: "A steadier focus pattern",
      message: "Your recent campaign shows fewer breaks in concentration.",
      evidenceRefs: ["interruption-pattern"]
    }]
  }, evidence);
  const report = createReadyReport(
    valid,
    evidence,
    { taskCount: 0, sessionCount: 2, windowDays: 56 },
    now.toISOString(),
    "test-model"
  );

  equal(report.insights[0].evidence[0], evidence[0].statement);

  let rejected = false;
  try {
    validateModelInsights({
      insights: [{
        category: "interruptions",
        tone: "warning",
        title: "Your next task",
        message: "Start a raid for the recommended task.",
        evidenceRefs: ["interruption-pattern"]
      }]
    }, evidence);
  } catch {
    rejected = true;
  }
  assert(rejected, "Task-level recommendations must be rejected.");
});

test("unit/studyOracle source signature changes when study evidence changes", () => {
  const tasks = [makeTask()];
  const sessions = [makeSession()];
  const before = createSourceSignature(tasks, sessions);
  const after = createSourceSignature(tasks, [makeSession({ actual_minutes: 50 })]);

  assert(before !== after, "Expected changed focus evidence to invalidate the cache.");
  const prompt = buildStudyOraclePrompt([], { taskCount: 1, sessionCount: 1, windowDays: 56 });
  assert(prompt.includes("never ranks individual tasks"), "Expected the planner boundary in the prompt.");
});

function makeTask(overrides: Partial<OracleTaskRow> = {}): OracleTaskRow {
  return {
    id: "task-1",
    module_code: "BT2102",
    deadline_at: "2026-07-22T12:00:00.000Z",
    estimated_minutes: 60,
    priority: "medium",
    status: "pending",
    completed_at: null,
    rescheduled_count: 0,
    created_at: "2026-07-01T00:00:00.000Z",
    ...overrides
  };
}

function makeSession(overrides: Partial<OracleFocusSessionRow> = {}): OracleFocusSessionRow {
  return {
    id: "session-1",
    task_id: null,
    module_code: "CS2030",
    started_at: "2026-07-20T13:00:00.000Z",
    ended_at: "2026-07-20T13:30:00.000Z",
    planned_minutes: 30,
    actual_minutes: 30,
    completed: true,
    interruption_count: 0,
    duration_seconds: 1800,
    interrupted: false,
    ...overrides
  };
}
