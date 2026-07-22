import { equal, test } from "../testRunner";
import { getLocalWeekStart } from "../../src/utils/week";

test("unit/week starts leaderboard weeks on local Monday midnight", () => {
  const wednesday = new Date(2026, 6, 15, 18, 30, 0);
  const start = getLocalWeekStart(wednesday);
  equal(start.getDay(), 1);
  equal(start.getDate(), 13);
  equal(start.getHours(), 0);
  equal(start.getMinutes(), 0);
});

test("unit/week maps Sunday to the preceding Monday", () => {
  const sunday = new Date(2026, 6, 19, 9, 0, 0);
  const start = getLocalWeekStart(sunday);
  equal(start.getDay(), 1);
  equal(start.getDate(), 13);
});
