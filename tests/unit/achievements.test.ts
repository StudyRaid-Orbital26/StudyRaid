import { assert, equal, test } from "../testRunner";
import { getAchievementTitle, getNextAchievement } from "../../src/utils/achievements";

test("unit/achievements returns correct title at each threshold level", () => {
  equal(getAchievementTitle(1), "Novice Scholar");
  equal(getAchievementTitle(2), "Page of the Archive");
  equal(getAchievementTitle(5), "Apprentice Raider");
  equal(getAchievementTitle(7), "Tome Seeker");
  equal(getAchievementTitle(10), "Dungeon Delver");
  equal(getAchievementTitle(12), "Lorekeeper");
  equal(getAchievementTitle(15), "Arcane Scholar");
  equal(getAchievementTitle(20), "Champion of the Archive");
  equal(getAchievementTitle(25), "Shadowmancer");
  equal(getAchievementTitle(30), "Elder Raider");
  equal(getAchievementTitle(40), "Grand Archivist");
  equal(getAchievementTitle(50), "Legendary Scholar");
});

test("unit/achievements returns previous title for levels between thresholds", () => {
  equal(getAchievementTitle(3), "Page of the Archive");
  equal(getAchievementTitle(4), "Page of the Archive");
  equal(getAchievementTitle(6), "Apprentice Raider");
  equal(getAchievementTitle(8), "Tome Seeker");
  equal(getAchievementTitle(9), "Tome Seeker");
  equal(getAchievementTitle(11), "Dungeon Delver");
  equal(getAchievementTitle(35), "Elder Raider");
  equal(getAchievementTitle(49), "Grand Archivist");
});

test("unit/achievements returns correct title beyond max level", () => {
  equal(getAchievementTitle(51), "Legendary Scholar");
  equal(getAchievementTitle(100), "Legendary Scholar");
});

test("unit/achievements detects title change when levelling through a threshold", () => {
  const prevTitle = getAchievementTitle(4);
  const newTitle = getAchievementTitle(5);
  assert(prevTitle !== newTitle, "Expected achievement title to change at level 5");
  equal(newTitle, "Apprentice Raider");
});

test("unit/achievements detects no title change when levelling between thresholds", () => {
  const prevTitle = getAchievementTitle(3);
  const newTitle = getAchievementTitle(4);
  equal(prevTitle, newTitle, "Expected no achievement change between levels 3 and 4");
});

test("unit/achievements getNextAchievement returns next threshold", () => {
  const next = getNextAchievement(1);
  assert(next !== null, "Expected a next achievement from level 1");
  equal(next!.level, 2);
  equal(next!.title, "Page of the Archive");
});

test("unit/achievements getNextAchievement returns null at max level", () => {
  const next = getNextAchievement(50);
  equal(next, null);
});

test("unit/achievements getNextAchievement returns correct next from mid-range", () => {
  const next = getNextAchievement(10);
  assert(next !== null, "Expected a next achievement from level 10");
  equal(next!.level, 12);
  equal(next!.title, "Lorekeeper");
});
