import type { RaidResult, RaidSaveResult, UserProgress } from "../types/raid";
import { calculateNextProgress } from "../utils/progression";

declare const require: (path: string) => { supabase: SupabaseQueryClient };

const schemaWarning =
  "Raid completed and study time was saved. Run the latest Supabase schema to enable raid history, XP, levels, and streak persistence.";

type SupabaseQueryClient = {
  from: (table: string) => any;
};

export async function saveRaidCompletion(userId: string, result: RaidResult): Promise<RaidSaveResult> {
  const { supabase } = require("../../lib/supabase");
  return saveRaidCompletionWithClient(supabase, userId, result);
}

export async function saveRaidCompletionWithClient(
  client: SupabaseQueryClient,
  userId: string,
  result: RaidResult
): Promise<RaidSaveResult> {
  const focusError = await saveFocusSessionForRaid(client, userId, result);
  const raidError = await saveRaidSession(client, userId, result);
  const { progress, errorMessage: progressError } = await saveUserProgress(client, userId, result);
  const schemaNeedsUpdate = [raidError, progressError].some((error) => error === schemaWarning);
  const errors = [focusError, schemaNeedsUpdate ? schemaWarning : null, raidError, progressError]
    .filter((error): error is string => Boolean(error))
    .filter((error, index, allErrors) => allErrors.indexOf(error) === index);

  return {
    progress,
    errorMessage: errors.length > 0 ? errors.join(" ") : null
  };
}

async function saveFocusSessionForRaid(client: SupabaseQueryClient, userId: string, result: RaidResult) {
  const { error } = await client.from("focus_sessions").insert({
    user_id: userId,
    task_id: result.taskId,
    module_code: result.moduleCode,
    planned_minutes: result.durationMinutes,
    actual_minutes: Math.max(0, Math.round(result.focusedSeconds / 60)),
    completed: result.focusedSeconds >= result.durationMinutes * 60,
    interruption_count: result.interruptions,
    duration_seconds: result.focusedSeconds,
    started_at: result.startedAt,
    ended_at: result.endedAt,
    interrupted: result.interruptions > 0
  });

  if (!error) {
    return null;
  }

  const fallback = await client.from("focus_sessions").insert({
    user_id: userId,
    duration_seconds: result.focusedSeconds,
    started_at: result.startedAt,
    ended_at: result.endedAt,
    interrupted: result.interruptions > 0
  });

  return fallback.error ? `Focus session save failed: ${fallback.error.message}` : null;
}

async function saveRaidSession(client: SupabaseQueryClient, userId: string, result: RaidResult) {
  const { error } = await client.from("raid_sessions").insert({
    user_id: userId,
    task_id: result.taskId,
    module_code: result.moduleCode,
    task_title: result.taskTitle,
    duration_minutes: result.durationMinutes,
    focused_seconds: result.focusedSeconds,
    interruptions: result.interruptions,
    damage_dealt: result.damageDealt,
    boss_name: result.bossName,
    boss_max_hp: result.bossMaxHp,
    boss_remaining_hp: result.bossRemainingHp,
    boss_defeated: result.bossDefeated,
    xp_gained: result.xpGained,
    combo_multiplier: result.comboMultiplier,
    created_at: result.endedAt
  });

  if (!error) {
    return null;
  }

  return isMissingSchemaError(error.message) ? schemaWarning : `Raid result save failed: ${error.message}`;
}

async function saveUserProgress(
  client: SupabaseQueryClient,
  userId: string,
  result: RaidResult
): Promise<RaidSaveResult> {
  const validStudySession = result.focusedSeconds >= 60 || result.bossDefeated;

  const { data, error } = await client
    .from("user_progress")
    .select("user_id, total_xp, level, current_streak, longest_streak, last_study_date, updated_at")
    .eq("user_id", userId)
    .maybeSingle();

  if (error) {
    return {
      progress: null,
      errorMessage: isMissingSchemaError(error.message) ? schemaWarning : `Progress load failed: ${error.message}`
    };
  }

  const currentProgress = data ? (data as UserProgress) : null;
  const nextProgress = {
    ...calculateNextProgress(currentProgress, result.xpGained, validStudySession),
    user_id: userId
  };

  const { data: savedProgress, error: saveError } = await client
    .from("user_progress")
    .upsert(nextProgress, { onConflict: "user_id" })
    .select("user_id, total_xp, level, current_streak, longest_streak, last_study_date, updated_at")
    .single();

  return {
    progress: saveError ? null : (savedProgress as UserProgress),
    errorMessage: saveError
      ? isMissingSchemaError(saveError.message)
        ? schemaWarning
        : `Progress save failed: ${saveError.message}`
      : null
  };
}

function isMissingSchemaError(message: string) {
  const normalized = message.toLowerCase();
  return normalized.includes("schema cache") || normalized.includes("could not find the table");
}
