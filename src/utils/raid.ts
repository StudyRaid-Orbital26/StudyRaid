import type { Boss, RaidResult, RaidState } from "../types/raid";
import type { Task } from "../types/task";

const minuteSeconds = 60;
const dayMs = 24 * 60 * 60 * 1000;

const priorityHpMultiplier: Record<Task["priority"], number> = {
  low: 0.9,
  medium: 1,
  high: 1.2,
  urgent: 1.3
};

const priorityXpBonus: Record<Task["priority"], number> = {
  low: 0,
  medium: 5,
  high: 12,
  urgent: 18
};

const bossTemplateByPriority: Record<
  Task["priority"],
  Pick<Boss, "name" | "emoji" | "spriteKey" | "difficultyLabel">
> = {
  low: { name: "Slime King", emoji: "S", spriteKey: "slime-king", difficultyLabel: "Easy" },
  medium: {
    name: "Deadline Goblin",
    emoji: "G",
    spriteKey: "deadline-goblin",
    difficultyLabel: "Medium"
  },
  high: { name: "Exam Dragon", emoji: "D", spriteKey: "exam-dragon", difficultyLabel: "Hard" },
  urgent: {
    name: "Assignment Wraith",
    emoji: "W",
    spriteKey: "assignment-wraith",
    difficultyLabel: "Urgent"
  }
};

export function generateBossForTask(task: Task | null, durationMinutes: number, now = new Date()): Boss {
  const baseHp = getBaseBossHp(durationMinutes);
  const priority = task?.priority ?? "free";
  const priorityMultiplier = task ? priorityHpMultiplier[task.priority] : 1;
  const deadlineMultiplier = task ? getDeadlineMultiplier(task.deadline_at, now) : 1;
  const template = task
    ? bossTemplateByPriority[task.priority]
    : {
        name: "Focus Phantom",
        emoji: "P",
        spriteKey: "focus-phantom" as const,
        difficultyLabel: "Normal" as const
      };
  const maxHp = Math.max(60, Math.round(baseHp * priorityMultiplier * deadlineMultiplier));

  return {
    ...template,
    maxHp,
    priority
  };
}

export function calculateCombo(uninterruptedSeconds: number, interruptions: number) {
  if (interruptions > 0 && uninterruptedSeconds < 5 * minuteSeconds) {
    return 1;
  }

  if (uninterruptedSeconds >= 30 * minuteSeconds) return 1.5;
  if (uninterruptedSeconds >= 20 * minuteSeconds) return 1.4;
  if (uninterruptedSeconds >= 10 * minuteSeconds) return 1.2;
  if (uninterruptedSeconds >= 5 * minuteSeconds) return 1.1;
  return 1;
}

export function calculateDamage(focusSeconds: number, interruptions: number, comboMultiplier: number) {
  const focusedMinutes = focusSeconds / minuteSeconds;
  const baseDamage = focusedMinutes * 12 * comboMultiplier;
  return applyInterruptionPenalty(Math.floor(baseDamage), interruptions);
}

export function applyInterruptionPenalty(currentDamage: number, interruptions: number) {
  if (interruptions <= 0) return Math.max(0, currentDamage);
  if (interruptions === 1) return Math.floor(currentDamage * 0.9);
  if (interruptions === 2) return Math.floor(currentDamage * 0.75);
  return Math.floor(currentDamage * 0.6);
}

export function isRaidCleared(currentBossHp: number) {
  return currentBossHp <= 0;
}

export function calculateXpReward(
  durationMinutes: number,
  focusedSeconds: number,
  damageDealt: number,
  interruptions: number,
  bossDefeated: boolean,
  priority: Task["priority"] | "free"
) {
  if (focusedSeconds < 60 || damageDealt <= 0) {
    return 0;
  }

  const priorityBonus = priority === "free" ? 0 : priorityXpBonus[priority];
  const baseXp = bossDefeated ? durationMinutes * 2 + priorityBonus : Math.floor(durationMinutes * 0.5);

  if (interruptions <= 0) return baseXp;
  if (interruptions === 1) return Math.floor(baseXp * 0.9);
  if (interruptions === 2) return Math.floor(baseXp * 0.75);
  return Math.floor(baseXp * 0.6);
}

export function buildRaidState(
  boss: Boss,
  elapsedSeconds: number,
  uninterruptedSeconds: number,
  interruptions: number
): RaidState {
  const comboMultiplier = calculateCombo(uninterruptedSeconds, interruptions);
  const damageDealt = calculateDamage(elapsedSeconds, interruptions, comboMultiplier);
  const bossRemainingHp = Math.max(0, boss.maxHp - damageDealt);

  return {
    boss,
    damageDealt,
    bossRemainingHp,
    comboMultiplier,
    interruptions,
    elapsedSeconds
  };
}

export function buildRaidResult(params: {
  completionKey: string;
  intendedGroupRaidId?: string | null;
  boss: Boss;
  task: Task | null;
  durationMinutes: number;
  focusedSeconds: number;
  uninterruptedSeconds: number;
  interruptions: number;
  startedAt: Date;
  endedAt?: Date;
}): RaidResult {
  const state = buildRaidState(
    params.boss,
    params.focusedSeconds,
    params.uninterruptedSeconds,
    params.interruptions
  );
  const bossDefeated = isRaidCleared(state.bossRemainingHp);

  return {
    completionKey: params.completionKey,
    intendedGroupRaidId: params.intendedGroupRaidId ?? null,
    taskId: params.task?.id ?? null,
    taskTitle: params.task?.title ?? "Free study raid",
    moduleCode: params.task?.module_code ?? null,
    durationMinutes: params.durationMinutes,
    focusedSeconds: params.focusedSeconds,
    uninterruptedSeconds: params.uninterruptedSeconds,
    interruptions: params.interruptions,
    damageDealt: state.damageDealt,
    bossName: params.boss.name,
    bossMaxHp: params.boss.maxHp,
    bossRemainingHp: state.bossRemainingHp,
    bossDefeated,
    xpGained: calculateXpReward(
      params.durationMinutes,
      params.focusedSeconds,
      state.damageDealt,
      params.interruptions,
      bossDefeated,
      params.boss.priority
    ),
    comboMultiplier: state.comboMultiplier,
    startedAt: params.startedAt.toISOString(),
    endedAt: (params.endedAt ?? new Date()).toISOString()
  };
}

function getBaseBossHp(durationMinutes: number) {
  if (durationMinutes <= 15) return 150;
  if (durationMinutes <= 25) return 300;
  if (durationMinutes <= 45) return 550;
  return 800;
}

function getDeadlineMultiplier(deadlineAt: string, now: Date) {
  const diffMs = new Date(deadlineAt).getTime() - now.getTime();

  if (!Number.isFinite(diffMs) || diffMs < 0) {
    return 1.2;
  }

  if (diffMs <= dayMs) return 1.2;
  if (diffMs <= 3 * dayMs) return 1.1;
  return 1;
}
