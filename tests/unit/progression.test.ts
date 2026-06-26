import { makeUserProgress } from "../helpers/factories";
import { equal, test } from "../testRunner";
import { calculateLevel, calculateNextProgress } from "../../src/utils/progression";

test("unit/progression increases level every 100 XP", () => {
  equal(calculateLevel(0), 1);
  equal(calculateLevel(99), 1);
  equal(calculateLevel(100), 2);
  equal(calculateLevel(250), 3);
});

test("unit/progression does not inflate streak twice on the same day", () => {
  const progress = calculateNextProgress(
    makeUserProgress({ current_streak: 3, last_study_date: "2026-06-23" }),
    20,
    true,
    new Date("2026-06-23T04:00:00.000Z")
  );

  equal(progress.current_streak, 3);
  equal(progress.longest_streak, 3);
});

test("unit/progression increments consecutive streaks and resets after gaps", () => {
  const consecutive = calculateNextProgress(
    makeUserProgress({ current_streak: 2, longest_streak: 2, last_study_date: "2026-06-22" }),
    20,
    true,
    new Date("2026-06-23T10:00:00.000Z")
  );
  const afterGap = calculateNextProgress(
    makeUserProgress({ current_streak: 5, longest_streak: 5, last_study_date: "2026-06-20" }),
    20,
    true,
    new Date("2026-06-23T10:00:00.000Z")
  );

  equal(consecutive.current_streak, 3);
  equal(afterGap.current_streak, 1);
  equal(afterGap.longest_streak, 5);
});
