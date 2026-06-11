import type { Task, TaskStatus } from "../types/task";

export type RankedTask = Task & {
  isOverdue: boolean;
  recommendationReason: string;
  recommendationScore: number;
  timeRemainingLabel: string;
};

const priorityScores: Record<Task["priority"], number> = {
  low: 8,
  medium: 16,
  high: 28,
  urgent: 40
};

const minuteMs = 60 * 1000;
const hourMs = 60 * minuteMs;
const dayMs = 24 * hourMs;

export function getEffectiveTaskStatus(task: Task, now = new Date()): TaskStatus {
  if (task.status === "completed") {
    return "completed";
  }

  return new Date(task.deadline_at).getTime() < now.getTime() ? "overdue" : "pending";
}

export function formatDeadline(deadlineAt: string) {
  const deadline = new Date(deadlineAt);

  return deadline.toLocaleString([], {
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    month: "short",
    year: "numeric"
  });
}

export function formatTimeRemaining(deadlineAt: string, now = new Date()) {
  const diffMs = new Date(deadlineAt).getTime() - now.getTime();
  const absMs = Math.abs(diffMs);
  const prefix = diffMs < 0 ? "Overdue by" : "Due in";

  if (absMs < hourMs) {
    const minutes = Math.max(1, Math.round(absMs / minuteMs));
    return diffMs < 0
      ? `${prefix} ${minutes} minute${minutes === 1 ? "" : "s"}`
      : "Due very soon";
  }

  if (absMs < dayMs) {
    const hours = Math.round(absMs / hourMs);
    return `${prefix} ${hours} hour${hours === 1 ? "" : "s"}`;
  }

  const days = Math.round(absMs / dayMs);

  if (diffMs >= 0 && days === 0) {
    return "Due today";
  }

  return `${prefix} ${days} day${days === 1 ? "" : "s"}`;
}

function getUrgencyScore(diffMs: number) {
  if (diffMs < 0) {
    const overdueDays = Math.min(5, Math.ceil(Math.abs(diffMs) / dayMs));
    return 80 + overdueDays * 4;
  }

  if (diffMs <= dayMs) return 60;
  if (diffMs <= 3 * dayMs) return 45;
  if (diffMs <= 7 * dayMs) return 30;
  return 15;
}

function getDurationAdjustment(task: Task, diffMs: number) {
  if (task.estimated_minutes <= 60 && diffMs <= 3 * dayMs) {
    return 10;
  }

  if (task.estimated_minutes <= 120 && diffMs <= dayMs) {
    return 6;
  }

  if (task.estimated_minutes >= 480 && diffMs > dayMs) {
    return -8;
  }

  return 0;
}

function getRecommendationReason(task: Task, isOverdue: boolean, diffMs: number) {
  if (isOverdue) return "Overdue task";
  if (task.priority === "urgent" && diffMs <= 3 * dayMs) return "Urgent deadline approaching";
  if ((task.priority === "high" || task.priority === "urgent") && diffMs <= 7 * dayMs) {
    return "Due soon and high priority";
  }
  if (task.estimated_minutes <= 60 && diffMs <= 3 * dayMs) {
    return "Short task that can be cleared quickly";
  }

  return "";
}

export function scoreTask(task: Task, now = new Date()) {
  const status = getEffectiveTaskStatus(task, now);

  if (status === "completed") {
    return {
      isOverdue: false,
      reason: "",
      score: 0
    };
  }

  const deadlineTime = new Date(task.deadline_at).getTime();
  const diffMs = deadlineTime - now.getTime();
  const urgencyScore = getUrgencyScore(diffMs);
  const priorityScore = priorityScores[task.priority];
  const durationAdjustment = getDurationAdjustment(task, diffMs);

  // Rescheduled tasks get a small lift so missed work stays visible after being moved.
  // The cap prevents repeatedly rescheduled tasks from overpowering every other deadline.
  const rescheduleScore = Math.min(task.rescheduled_count * 3, 12);
  const score = urgencyScore + priorityScore + durationAdjustment + rescheduleScore;

  return {
    isOverdue: status === "overdue",
    reason: getRecommendationReason(task, status === "overdue", diffMs),
    score
  };
}

export function rankTasks(tasks: Task[], now = new Date()): RankedTask[] {
  return tasks
    .map((task) => {
      const scored = scoreTask(task, now);
      const status = getEffectiveTaskStatus(task, now);

      return {
        ...task,
        isOverdue: scored.isOverdue,
        recommendationReason: scored.reason,
        recommendationScore: scored.score,
        status,
        timeRemainingLabel: formatTimeRemaining(task.deadline_at, now)
      };
    })
    .sort((first, second) => {
      if (first.status === "completed" && second.status !== "completed") return 1;
      if (first.status !== "completed" && second.status === "completed") return -1;
      if (second.recommendationScore !== first.recommendationScore) {
        return second.recommendationScore - first.recommendationScore;
      }

      return new Date(first.deadline_at).getTime() - new Date(second.deadline_at).getTime();
    });
}

export function getRecommendedTask(tasks: Task[], now = new Date()) {
  return rankTasks(tasks, now).find((task) => task.status !== "completed") ?? null;
}
