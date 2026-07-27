import { makeTask, makeUserProgress } from "../helpers/factories";
import { MockSupabaseClient } from "../helpers/mockSupabase";
import { assert, equal, test } from "../testRunner";
import { saveRaidCompletionWithClient } from "../../src/services/raidService";
import { buildProductivityAnalytics } from "../../src/utils/analytics";
import { buildRaidResult, generateBossForTask } from "../../src/utils/raid";
import { getAchievementTitle } from "../../src/utils/achievements";
import { calculateLevel } from "../../src/utils/progression";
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

test("system/coreLoop level-up is detected when XP crosses a 100-point threshold", () => {
  const prevXp = 95;
  const newXp = 95 + 10;
  const prevLevel = calculateLevel(prevXp);
  const newLevel = calculateLevel(newXp);

  assert(newLevel > prevLevel, "Level should increase when XP crosses threshold");
  equal(prevLevel, 1);
  equal(newLevel, 2);
});

test("system/coreLoop no level-up when XP gain stays within the same level", () => {
  const prevXp = 50;
  const newXp = 50 + 30;
  const prevLevel = calculateLevel(prevXp);
  const newLevel = calculateLevel(newXp);

  equal(prevLevel, newLevel, "Level should not change when XP stays within same band");
});

test("system/coreLoop achievement title changes when level crosses an achievement threshold", () => {
  const prevTitle = getAchievementTitle(4);
  const newTitle = getAchievementTitle(5);

  assert(prevTitle !== newTitle, "Achievement title should change at level 5");
  equal(newTitle, "Apprentice Raider");
});

test("system/coreLoop achievement title unchanged when level-up does not cross a threshold", () => {
  const prevTitle = getAchievementTitle(3);
  const newTitle = getAchievementTitle(4);

  equal(prevTitle, newTitle, "Achievement title should not change between levels 3 and 4");
});

test("system/coreLoop raid XP gain triggers level-up after crossing threshold", async () => {
  const task = makeTask({ id: "task-lu", priority: "medium", estimated_minutes: 60 });
  const now = new Date("2026-06-23T12:00:00.000Z");
  const boss = generateBossForTask(task, 25, now);
  const raidResult = buildRaidResult({
    completionKey: "33333333-3333-4333-8333-333333333333",
    intendedGroupRaidId: null,
    boss,
    task,
    durationMinutes: 25,
    focusedSeconds: 25 * 60,
    uninterruptedSeconds: 25 * 60,
    interruptions: 0,
    startedAt: new Date("2026-06-23T12:00:00.000Z"),
    endedAt: new Date("2026-06-23T12:25:00.000Z")
  });

  const client = new MockSupabaseClient({
    rpc: {
      complete_solo_raid: () => ({
        data: {
          focus_session_id: "lu-focus",
          progress: makeUserProgress({ total_xp: 105, level: 2, last_study_date: "2026-06-23" })
        },
        error: null
      })
    }
  });

  const saved = await saveRaidCompletionWithClient(client, "user-1", raidResult);

  assert(saved.progress !== null, "Progress should be saved after raid");
  equal(saved.progress!.level, 2);
  assert(saved.progress!.total_xp >= 100, "XP should have crossed the level-up threshold");

  const prevTitle = getAchievementTitle(1);
  const newTitle = getAchievementTitle(saved.progress!.level);
  assert(prevTitle !== newTitle, "Achievement title should change when levelling from 1 to 2");
  equal(newTitle, "Page of the Archive");
});
