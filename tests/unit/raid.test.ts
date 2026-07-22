import { makeTask } from "../helpers/factories";
import { assert, equal, test } from "../testRunner";
import {
  buildRaidResult,
  calculateCombo,
  calculateDamage,
  calculateXpReward,
  generateBossForTask
} from "../../src/utils/raid";

const now = new Date("2026-06-23T12:00:00.000Z");

test("unit/raid generates harder bosses for urgent near-deadline tasks", () => {
  const low = makeTask({ priority: "low", deadline_at: "2026-07-10T12:00:00.000Z" });
  const urgent = makeTask({ priority: "urgent", deadline_at: "2026-06-24T12:00:00.000Z" });

  const lowBoss = generateBossForTask(low, 25, now);
  const urgentBoss = generateBossForTask(urgent, 25, now);

  equal(lowBoss.name, "Slime King");
  equal(urgentBoss.name, "Assignment Wraith");
  assert(urgentBoss.maxHp > lowBoss.maxHp, "Urgent near-deadline boss should have higher HP");
});

test("unit/raid rewards uninterrupted focus with combo and penalizes interruptions", () => {
  const cleanCombo = calculateCombo(20 * 60, 0);
  const resetCombo = calculateCombo(2 * 60, 1);
  const cleanDamage = calculateDamage(25 * 60, 0, cleanCombo);
  const interruptedDamage = calculateDamage(25 * 60, 2, resetCombo);

  equal(cleanCombo, 1.4);
  equal(resetCombo, 1);
  assert(cleanDamage > interruptedDamage, "Interrupted raid should deal less damage");
});

test("unit/raid builds a complete raid result and calculates XP", () => {
  const task = makeTask({ priority: "high" });
  const boss = generateBossForTask(task, 25, now);
  const result = buildRaidResult({
    completionKey: "11111111-1111-4111-8111-111111111111",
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

  equal(result.taskId, task.id);
  assert(result.damageDealt > 0, "Raid should deal positive damage");
  equal(calculateXpReward(25, 20, result.damageDealt, 0, true, "high"), 0);
});
