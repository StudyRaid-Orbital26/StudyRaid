import type { RaidResult, RaidSaveResult, UserProgress } from "../types/raid";

declare const require: (path: string) => { supabase: SupabaseRpcClient };

type SupabaseRpcClient = {
  rpc: (
    functionName: string,
    args: Record<string, unknown>
  ) => Promise<{ data: unknown; error: { message: string } | null }>;
};

type CompleteSoloRaidResponse = {
  focus_session_id?: string;
  progress?: UserProgress | null;
  already_processed?: boolean;
};

export async function saveRaidCompletion(_userId: string, result: RaidResult): Promise<RaidSaveResult> {
  const { supabase } = require("../../lib/supabase");
  return saveRaidCompletionWithClient(supabase, _userId, result);
}

export async function saveRaidCompletionWithClient(
  client: SupabaseRpcClient,
  _userId: string,
  result: RaidResult
): Promise<RaidSaveResult> {
  const { data, error } = await client.rpc("complete_solo_raid", {
    p_completion_key: result.completionKey,
    p_task_id: result.taskId,
    p_duration_minutes: result.durationMinutes,
    p_focused_seconds: result.focusedSeconds,
    p_uninterrupted_seconds: result.uninterruptedSeconds,
    p_interruptions: result.interruptions,
    p_started_at: result.startedAt,
    p_ended_at: result.endedAt,
    p_intended_group_raid_id: result.intendedGroupRaidId
  });

  if (error) {
    return {
      progress: null,
      focusSessionId: null,
      errorMessage: normalizeSaveError(error.message),
      retryable: !error.message.toLowerCase().includes("invalid focus-session evidence")
    };
  }

  const saved = (data ?? {}) as CompleteSoloRaidResponse;
  return {
    progress: saved.progress ?? null,
    focusSessionId: saved.focus_session_id ?? null,
    errorMessage: null,
    retryable: false
  };
}

function normalizeSaveError(message: string) {
  const normalized = message.toLowerCase();
  if (normalized.includes("schema cache") || normalized.includes("could not find the function")) {
    return "Raid was not saved. Apply the cooperative-raids Supabase migration to enable authoritative session rewards.";
  }
  if (normalized.includes("invalid focus-session evidence")) {
    return "The focus session could not be validated and no rewards were granted.";
  }
  return message.length <= 180
    ? message
    : "The raid could not be saved. Check your connection and retry with the same completion.";
}
