import { supabase } from "../../lib/supabase";
import type { StudyOracleReport } from "../types/studyOracle";

type ReportResponse = {
  report?: unknown;
  error?: unknown;
  diagnostic?: unknown;
};

export async function loadCachedStudyOracleReport(userId: string) {
  const { data, error } = await supabase
    .from("study_insight_reports")
    .select("report")
    .eq("user_id", userId)
    .maybeSingle();

  if (error) {
    return { report: null, errorMessage: normalizeOracleError(error.message) };
  }

  return {
    report: normalizeStudyOracleReport(data?.report),
    errorMessage: null
  };
}

export async function generateStudyOracleReport() {
  const { data, error } = await supabase.functions.invoke<ReportResponse>("generate-study-insights", {
    body: {
      timezoneOffsetMinutes: new Date().getTimezoneOffset()
    }
  });

  if (error) {
    return { report: null, errorMessage: await readFunctionErrorMessage(error) };
  }

  const report = normalizeStudyOracleReport(data?.report);
  if (!report) {
    return { report: null, errorMessage: "The Study Oracle returned an invalid report." };
  }

  return { report, errorMessage: null };
}

export function normalizeStudyOracleReport(value: unknown): StudyOracleReport | null {
  if (!isRecord(value) || value.version !== 1) return null;
  if (value.status !== "ready" && value.status !== "collecting") return null;
  if (typeof value.generatedAt !== "string" || !isRecord(value.history) || !Array.isArray(value.insights)) {
    return null;
  }

  const history = value.history;
  if (
    typeof history.taskCount !== "number" ||
    typeof history.sessionCount !== "number" ||
    typeof history.windowDays !== "number"
  ) {
    return null;
  }

  const insights = value.insights.filter(isValidInsight);
  if (value.status === "ready" && insights.length === 0) return null;

  return {
    version: 1,
    status: value.status,
    generatedAt: value.generatedAt,
    model: typeof value.model === "string" ? value.model : null,
    history: {
      taskCount: history.taskCount,
      sessionCount: history.sessionCount,
      windowDays: history.windowDays
    },
    insights,
    collectingMessage: typeof value.collectingMessage === "string" ? value.collectingMessage : null
  };
}

function isValidInsight(value: unknown): value is StudyOracleReport["insights"][number] {
  if (!isRecord(value)) return false;
  const validCategories = [
    "focus_time",
    "module_balance",
    "workload_pattern",
    "consistency",
    "interruptions",
    "planning_accuracy"
  ];
  return (
    typeof value.id === "string" &&
    typeof value.category === "string" && validCategories.includes(value.category) &&
    (value.tone === "positive" || value.tone === "neutral" || value.tone === "warning") &&
    typeof value.title === "string" &&
    typeof value.message === "string" &&
    Array.isArray(value.evidence) &&
    value.evidence.every((item) => typeof item === "string") &&
    (value.confidence === "medium" || value.confidence === "high")
  );
}

function normalizeOracleError(message: string) {
  const normalized = message.toLowerCase();
  if (normalized.includes("study_insight_reports") || normalized.includes("schema cache")) {
    return "Study Oracle setup is incomplete. Apply the Study Oracle Supabase migration.";
  }
  if (normalized.includes("failed to send") || normalized.includes("fetch")) {
    return "The Study Oracle could not connect right now.";
  }
  if (normalized.includes("non-2xx") || normalized.includes("edge function")) {
    return "The Study Oracle is temporarily unavailable.";
  }
  return message.length <= 160 ? message : "The Study Oracle is temporarily unavailable.";
}

async function readFunctionErrorMessage(error: { message: string; context?: unknown }) {
  const context = error.context as { json?: () => Promise<unknown> } | undefined;
  if (typeof context?.json === "function") {
    try {
      const payload = await context.json();
      if (isRecord(payload) && typeof payload.error === "string") {
        return normalizeOracleError(payload.error);
      }
    } catch {
      // Fall back to the Supabase error message when the response body is unavailable.
    }
  }
  return normalizeOracleError(error.message);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
