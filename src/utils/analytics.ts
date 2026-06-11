import type { FocusSession } from "../types/focusSession";
import type { Task } from "../types/task";

export type StudyTimeTotals = {
  todayMinutes: number;
  weekMinutes: number;
  overallMinutes: number;
};

export type ModuleStudyEffort = {
  moduleCode: string;
  minutes: number;
};

export type TaskCompletionStats = {
  completed: number;
  pending: number;
  overdue: number;
  completionRate: number;
};

export type WeeklyStudyDay = {
  label: string;
  dateKey: string;
  minutes: number;
};

export type FocusConsistencyStats = {
  daysStudiedThisWeek: number;
  currentStreak: number;
  averageStudyTimePerActiveDay: number;
  averageSessionLength: number;
  sessionsThisWeek: number;
};

export type InterruptionInsights = {
  totalInterruptions: number;
  averageInterruptionsPerSession: number;
  mostInterruptedModule: string | null;
  zeroInterruptionSessions: number;
  zeroInterruptionRate: number;
};

export type ProductivityAnalytics = {
  totals: StudyTimeTotals;
  moduleEffort: ModuleStudyEffort[];
  taskCompletion: TaskCompletionStats;
  weeklyTrend: WeeklyStudyDay[];
  focusConsistency: FocusConsistencyStats;
  interruptions: InterruptionInsights;
};

const dayLabels = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function formatMinutes(minutes: number) {
  const safeMinutes = Math.max(0, Math.round(minutes));
  const hours = Math.floor(safeMinutes / 60);
  const remainingMinutes = safeMinutes % 60;

  if (hours === 0) return `${remainingMinutes}min`;
  if (remainingMinutes === 0) return `${hours}h`;
  return `${hours}h ${remainingMinutes}min`;
}

export function getCurrentWeekRange(now = new Date()) {
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);

  const daysSinceMonday = (start.getDay() + 6) % 7;
  start.setDate(start.getDate() - daysSinceMonday);

  const end = new Date(start);
  end.setDate(start.getDate() + 7);

  return { start, end };
}

export function getSessionMinutes(session: FocusSession) {
  // Newer rows store actual_minutes directly. Older rows only have duration_seconds,
  // so we derive minutes from the timer duration to keep existing data useful.
  if (isPositiveNumber(session.actual_minutes)) {
    return Math.round(session.actual_minutes);
  }

  if (isPositiveNumber(session.duration_seconds)) {
    return Math.round(session.duration_seconds / 60);
  }

  if (session.started_at && session.ended_at) {
    const started = new Date(session.started_at).getTime();
    const ended = new Date(session.ended_at).getTime();
    const diffMinutes = (ended - started) / 60000;
    return Number.isFinite(diffMinutes) && diffMinutes > 0 ? Math.round(diffMinutes) : 0;
  }

  return 0;
}

export function groupSessionsByModule(sessions: FocusSession[], tasks: Task[] = []) {
  const taskModuleById = new Map(tasks.map((task) => [task.id, task.module_code]));
  const moduleMinutes = new Map<string, number>();

  sessions.forEach((session) => {
    const moduleCode = normalizeModuleCode(
      session.module_code ?? (session.task_id ? taskModuleById.get(session.task_id) : null)
    );

    if (!moduleCode) return;

    moduleMinutes.set(moduleCode, (moduleMinutes.get(moduleCode) ?? 0) + getSessionMinutes(session));
  });

  return Array.from(moduleMinutes.entries())
    .map(([moduleCode, minutes]) => ({ moduleCode, minutes }))
    .sort((left, right) => right.minutes - left.minutes);
}

export function calculateCompletionRate(completed: number, total: number) {
  if (total === 0) return 0;
  return Math.round((completed / total) * 100);
}

export function calculateTotalStudyTime(sessions: FocusSession[], now = new Date()): StudyTimeTotals {
  const todayStart = new Date(now);
  todayStart.setHours(0, 0, 0, 0);

  const tomorrowStart = new Date(todayStart);
  tomorrowStart.setDate(todayStart.getDate() + 1);

  const { start: weekStart, end: weekEnd } = getCurrentWeekRange(now);

  return sessions.reduce<StudyTimeTotals>(
    (totals, session) => {
      const startedAt = new Date(session.started_at);
      const minutes = getSessionMinutes(session);

      totals.overallMinutes += minutes;

      if (isWithinRange(startedAt, todayStart, tomorrowStart)) {
        totals.todayMinutes += minutes;
      }

      if (isWithinRange(startedAt, weekStart, weekEnd)) {
        totals.weekMinutes += minutes;
      }

      return totals;
    },
    { todayMinutes: 0, weekMinutes: 0, overallMinutes: 0 }
  );
}

export function calculateTaskCompletionStats(tasks: Task[], now = new Date()): TaskCompletionStats {
  const stats = tasks.reduce(
    (current, task) => {
      const isCompleted = task.status === "completed" || Boolean(task.completed_at);
      const isOverdue =
        !isCompleted &&
        (task.status === "overdue" || new Date(task.deadline_at).getTime() < now.getTime());

      if (isCompleted) current.completed += 1;
      else if (isOverdue) current.overdue += 1;
      else current.pending += 1;

      return current;
    },
    { completed: 0, pending: 0, overdue: 0 }
  );

  return {
    ...stats,
    completionRate: calculateCompletionRate(stats.completed, tasks.length)
  };
}

export function calculateWeeklyStudyTrend(sessions: FocusSession[], now = new Date()): WeeklyStudyDay[] {
  const { start } = getCurrentWeekRange(now);

  return Array.from({ length: 7 }, (_, index) => {
    const day = new Date(start);
    day.setDate(start.getDate() + index);

    const nextDay = new Date(day);
    nextDay.setDate(day.getDate() + 1);

    const minutes = sessions.reduce((total, session) => {
      const startedAt = new Date(session.started_at);
      return isWithinRange(startedAt, day, nextDay) ? total + getSessionMinutes(session) : total;
    }, 0);

    return {
      label: dayLabels[day.getDay()],
      dateKey: toDateKey(day),
      minutes
    };
  });
}

export function calculateFocusConsistency(
  sessions: FocusSession[],
  weeklyTrend: WeeklyStudyDay[],
  now = new Date()
): FocusConsistencyStats {
  const activeDays = weeklyTrend.filter((day) => day.minutes > 0);
  const weekMinutes = weeklyTrend.reduce((total, day) => total + day.minutes, 0);
  const totalMinutes = sessions.reduce((total, session) => total + getSessionMinutes(session), 0);
  const { start: weekStart, end: weekEnd } = getCurrentWeekRange(now);
  const sessionsThisWeek = sessions.filter((session) =>
    isWithinRange(new Date(session.started_at), weekStart, weekEnd)
  ).length;

  return {
    daysStudiedThisWeek: activeDays.length,
    currentStreak: calculateCurrentStudyStreak(sessions, now),
    averageStudyTimePerActiveDay: activeDays.length > 0 ? Math.round(weekMinutes / activeDays.length) : 0,
    averageSessionLength: sessions.length > 0 ? Math.round(totalMinutes / sessions.length) : 0,
    sessionsThisWeek
  };
}

export function calculateInterruptionInsights(
  sessions: FocusSession[],
  tasks: Task[] = []
): InterruptionInsights {
  const taskModuleById = new Map(tasks.map((task) => [task.id, task.module_code]));
  const interruptionsByModule = new Map<string, number>();
  let totalInterruptions = 0;
  let zeroInterruptionSessions = 0;

  sessions.forEach((session) => {
    // The old focus engine stored a boolean interrupted flag. Newer rows can
    // store exact interruption_count, so we prefer that when it exists.
    const interruptionCount = isNonNegativeNumber(session.interruption_count)
      ? session.interruption_count
      : session.interrupted
        ? 1
        : 0;

    totalInterruptions += interruptionCount;

    if (interruptionCount === 0) {
      zeroInterruptionSessions += 1;
    }

    const moduleCode = normalizeModuleCode(
      session.module_code ?? (session.task_id ? taskModuleById.get(session.task_id) : null)
    );

    if (moduleCode && interruptionCount > 0) {
      interruptionsByModule.set(moduleCode, (interruptionsByModule.get(moduleCode) ?? 0) + interruptionCount);
    }
  });

  const mostInterruptedModule =
    Array.from(interruptionsByModule.entries()).sort((left, right) => right[1] - left[1])[0]?.[0] ?? null;

  return {
    totalInterruptions,
    averageInterruptionsPerSession:
      sessions.length > 0 ? Math.round((totalInterruptions / sessions.length) * 10) / 10 : 0,
    mostInterruptedModule,
    zeroInterruptionSessions,
    zeroInterruptionRate: calculateCompletionRate(zeroInterruptionSessions, sessions.length)
  };
}

export function buildProductivityAnalytics(
  tasks: Task[],
  sessions: FocusSession[],
  now = new Date()
): ProductivityAnalytics {
  const weeklyTrend = calculateWeeklyStudyTrend(sessions, now);

  return {
    totals: calculateTotalStudyTime(sessions, now),
    moduleEffort: groupSessionsByModule(sessions, tasks),
    taskCompletion: calculateTaskCompletionStats(tasks, now),
    weeklyTrend,
    focusConsistency: calculateFocusConsistency(sessions, weeklyTrend, now),
    interruptions: calculateInterruptionInsights(sessions, tasks)
  };
}

function calculateCurrentStudyStreak(sessions: FocusSession[], now: Date) {
  const activeDateKeys = new Set(
    sessions.filter((session) => getSessionMinutes(session) > 0).map((session) => toDateKey(new Date(session.started_at)))
  );

  let streak = 0;
  const cursor = new Date(now);
  cursor.setHours(0, 0, 0, 0);

  while (activeDateKeys.has(toDateKey(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }

  return streak;
}

function isWithinRange(date: Date, start: Date, end: Date) {
  const time = date.getTime();
  return Number.isFinite(time) && time >= start.getTime() && time < end.getTime();
}

function toDateKey(date: Date) {
  const year = date.getFullYear();
  const month = `${date.getMonth() + 1}`.padStart(2, "0");
  const day = `${date.getDate()}`.padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function normalizeModuleCode(value: string | null | undefined) {
  const normalized = value?.trim().toUpperCase();
  return normalized ? normalized : null;
}

function isPositiveNumber(value: number | null | undefined): value is number {
  return typeof value === "number" && Number.isFinite(value) && value > 0;
}

function isNonNegativeNumber(value: number | null | undefined): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0;
}
