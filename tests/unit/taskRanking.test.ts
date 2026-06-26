import { makeTask } from "../helpers/factories";
import { assert, equal, test } from "../testRunner";
import { getRecommendedTask, rankTasks, scoreTask } from "../../src/utils/taskRanking";

const now = new Date("2026-06-23T12:00:00.000Z");

test("unit/taskRanking recommends overdue work before future work", () => {
  const overdue = makeTask({ id: "overdue", deadline_at: "2026-06-22T12:00:00.000Z", priority: "medium" });
  const future = makeTask({ id: "future", deadline_at: "2026-06-30T12:00:00.000Z", priority: "urgent" });

  const ranked = rankTasks([future, overdue], now);

  equal(ranked[0].id, "overdue");
  assert(ranked[0].isOverdue, "Expected the top ranked task to be marked overdue");
});

test("unit/taskRanking keeps completed tasks out of recommendation", () => {
  const completed = makeTask({ id: "done", status: "completed", completed_at: "2026-06-22T12:00:00.000Z" });
  const pending = makeTask({ id: "todo", status: "pending", deadline_at: "2026-06-24T12:00:00.000Z" });

  const recommended = getRecommendedTask([completed, pending], now);

  equal(recommended?.id, "todo");
});

test("unit/taskRanking applies priority, duration, and capped reschedule scoring", () => {
  const low = makeTask({ priority: "low", rescheduled_count: 0, estimated_minutes: 180 });
  const urgent = makeTask({ priority: "urgent", rescheduled_count: 20, estimated_minutes: 45 });

  const lowScore = scoreTask(low, now).score;
  const urgentScore = scoreTask(urgent, now).score;

  assert(urgentScore > lowScore, "Urgent short rescheduled task should score higher than low priority task");
  equal(scoreTask(makeTask({ rescheduled_count: 4 }), now).score, scoreTask(makeTask({ rescheduled_count: 99 }), now).score);
});
