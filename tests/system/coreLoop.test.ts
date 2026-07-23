import { makeTask, makeUserProgress } from "../helpers/factories";
import { MockSupabaseClient } from "../helpers/mockSupabase";
import { assert, equal, test } from "../testRunner";
import { saveRaidCompletionWithClient } from "../../src/services/raidService";
import { buildProductivityAnalytics } from "../../src/utils/analytics";
import { buildRaidResult, generateBossForTask } from "../../src/utils/raid";
import { getRecommendedTask } from "../../src/utils/taskRanking";
import type { FocusSession } from "../../src/types/focusSession";

test("system/coreLoop covers plan -> recommend -> raid -> persist -> analytics", async () => {
  const now = new Date("2026-06-23T12:00:00.000Z");
  const tasks = [
    makeTask({ id: "reading", title: "Read lecture notes", priority: "low", deadline_at: "2026-07-01T12:00:00.000Z" }),
    makeTask({
      id: "assignment",
      title: "Submit assignment",
      module_code: "CS2100",
      priority: "urgent",
      deadline_at: "2026-06-24T12:00:00.000Z",
      estimated_minutes: 60
    })
  ];

  const recommended = getRecommendedTask(tasks, now);
  assert(recommended, "Expected a recommended task");
  equal(recommended.id, "assignment");

  const boss = generateBossForTask(recommended, 25, now);
  const raidResult = buildRaidResult({
    completionKey: "22222222-2222-4222-8222-222222222222",
    intendedGroupRaidId: null,
    boss,
    task: recommended,
    durationMinutes: 25,
    focusedSeconds: 25 * 60,
    uninterruptedSeconds: 25 * 60,
    interruptions: 0,
    startedAt: new Date("2026-06-23T12:00:00.000Z"),
    endedAt: new Date("2026-06-23T12:25:00.000Z")
  });

  const savedFocusSessions: FocusSession[] = [];
  const client = new MockSupabaseClient({
    rpc: {
      complete_solo_raid: (payload) => {
        const args = payload as Record<string, unknown>;
        savedFocusSessions.push({
          id: "saved-focus",
          user_id: "user-1",
          task_id: args.p_task_id as string,
          module_code: "CS2100",
          planned_minutes: args.p_duration_minutes as number,
          actual_minutes: 25,
          completed: true,
          interruption_count: args.p_interruptions as number,
          duration_seconds: args.p_focused_seconds as number,
          started_at: args.p_started_at as string,
          ended_at: args.p_ended_at as string,
          interrupted: false,
          created_at: args.p_ended_at as string
        });
        return {
          data: {
            focus_session_id: "saved-focus",
            progress: makeUserProgress({ total_xp: 135, level: 2, last_study_date: "2026-06-23" })
          },
          error: null
        };
      }
    }
  });

  const saved = await saveRaidCompletionWithClient(client, "user-1", raidResult);
  const analytics = buildProductivityAnalytics(tasks, savedFocusSessions, new Date("2026-06-23T13:00:00.000Z"));

  equal(raidResult.bossName, "Assignment Wraith");
  assert(raidResult.damageDealt > 0, "Raid should convert focused time into damage");
  assert((saved.progress?.total_xp ?? 0) > 80, "Progress should gain XP");
  equal(analytics.totals.todayMinutes, 25);
  equal(analytics.moduleEffort[0].moduleCode, "CS2100");
  equal(analytics.interruptions.zeroInterruptionRate, 100);
});
