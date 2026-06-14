import type { UserProgress } from "../types/raid";

export function calculateLevel(totalXp: number) {
  return Math.floor(Math.max(0, totalXp) / 100) + 1;
}

export function getTodayKey(now = new Date()) {
  const year = now.getFullYear();
  const month = `${now.getMonth() + 1}`.padStart(2, "0");
  const day = `${now.getDate()}`.padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function calculateNextProgress(
  current: UserProgress | null,
  xpGained: number,
  validStudySession: boolean,
  now = new Date()
): UserProgress {
  const todayKey = getTodayKey(now);
  const totalXp = Math.max(0, (current?.total_xp ?? 0) + xpGained);
  const currentStreak = validStudySession
    ? calculateNextStreak(current?.last_study_date ?? null, current?.current_streak ?? 0, todayKey)
    : current?.current_streak ?? 0;

  return {
    user_id: current?.user_id ?? "",
    total_xp: totalXp,
    level: calculateLevel(totalXp),
    current_streak: currentStreak,
    longest_streak: Math.max(current?.longest_streak ?? 0, currentStreak),
    last_study_date: validStudySession ? todayKey : current?.last_study_date ?? null,
    updated_at: now.toISOString()
  };
}

function calculateNextStreak(lastStudyDate: string | null, currentStreak: number, todayKey: string) {
  if (lastStudyDate === todayKey) {
    return currentStreak;
  }

  const yesterday = new Date(`${todayKey}T00:00:00`);
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayKey = getTodayKey(yesterday);

  if (lastStudyDate === yesterdayKey) {
    return currentStreak + 1;
  }

  return 1;
}
