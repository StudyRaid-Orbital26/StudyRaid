import type { Task } from "./task";

export type Boss = {
  name: string;
  emoji: string;
  spriteKey: "slime-king" | "deadline-goblin" | "exam-dragon" | "assignment-wraith" | "focus-phantom";
  difficultyLabel: "Easy" | "Medium" | "Hard" | "Urgent" | "Normal";
  maxHp: number;
  priority: Task["priority"] | "free";
};

export type RaidState = {
  boss: Boss;
  damageDealt: number;
  bossRemainingHp: number;
  comboMultiplier: number;
  interruptions: number;
  elapsedSeconds: number;
};

export type RaidResult = {
  completionKey: string;
  intendedGroupRaidId: string | null;
  taskId: string | null;
  taskTitle: string;
  moduleCode: string | null;
  durationMinutes: number;
  focusedSeconds: number;
  uninterruptedSeconds: number;
  interruptions: number;
  damageDealt: number;
  bossName: string;
  bossMaxHp: number;
  bossRemainingHp: number;
  bossDefeated: boolean;
  xpGained: number;
  comboMultiplier: number;
  startedAt: string;
  endedAt: string;
};

export type RaidSession = RaidResult & {
  id: string;
  userId: string;
  createdAt: string;
};

export type UserProgress = {
  user_id: string;
  total_xp: number;
  level: number;
  current_streak: number;
  longest_streak: number;
  last_study_date: string | null;
  updated_at: string;
};

export type RaidSaveResult = {
  progress: UserProgress | null;
  errorMessage: string | null;
  focusSessionId: string | null;
  retryable?: boolean;
};
