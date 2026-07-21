import "@supabase/functions-js/edge-runtime.d.ts";
import { withSupabase } from "@supabase/server";
import type { SupabaseClient } from "@supabase/supabase-js";

import {
  buildStudyOracleEvidence,
  buildStudyOraclePrompt,
  createCollectingReport,
  createReadyReport,
  createSourceSignature,
  validateModelInsights,
  type OracleFocusSessionRow,
  type OracleHistorySummary,
  type OracleTaskRow,
  type StudyOracleReport
} from "../_shared/studyOracle.ts";

const historyWindowDays = 56;
const readyCacheHours = 24;
const collectingCacheHours = 6;
const studyOracleModels = ["gemini-3.5-flash", "gemini-3.1-flash-lite"] as const;
const geminiTimeoutMs = 25_000;

type RequestPayload = {
  timezoneOffsetMinutes?: number;
};

type CachedReportRow = {
  user_id: string;
  report: StudyOracleReport;
  source_signature: string;
  generated_at: string;
  valid_until: string;
  model_provider: string;
  model_name: string | null;
};

type GeminiInteractionResponse = {
  candidates?: Array<{
    content?: { parts?: Array<{ text?: string }> };
    finishReason?: string;
    finishMessage?: string;
  }>;
  promptFeedback?: { blockReason?: string };
  error?: { code?: number; message?: string; status?: string };
};

class GeminiApiError extends Error {
  constructor(
    readonly statusCode: number,
    readonly providerStatus: string | null,
    message: string
  ) {
    super(message);
    this.name = "GeminiApiError";
  }
}

type GeminiDiagnostic =
  | "api_key_rejected"
  | "quota_unavailable"
  | "billing_or_region"
  | "request_rejected"
  | "invalid_response"
  | "provider_timeout"
  | "provider_unavailable";

export default {
  fetch: withSupabase({ auth: "user" }, async (req, ctx) => {
    if (req.method !== "POST") {
      return Response.json({ error: "Method not allowed." }, { status: 405 });
    }

    const userId = getAuthenticatedUserId(ctx.userClaims);
    if (!userId) {
      return Response.json({ error: "Authenticated user was not available." }, { status: 401 });
    }

    const payload = await readPayload(req);
    const timezoneOffsetMinutes = normalizeTimezoneOffset(payload.timezoneOffsetMinutes);
    const now = new Date();
    const historyStart = new Date(now.getTime() - historyWindowDays * 24 * 60 * 60 * 1000).toISOString();

    const [tasksResult, sessionsResult, cachedResult] = await Promise.all([
      ctx.supabase
        .from("tasks")
        .select("id, module_code, deadline_at, estimated_minutes, priority, status, completed_at, rescheduled_count, created_at")
        .eq("user_id", userId)
        .order("deadline_at", { ascending: true }),
      ctx.supabase
        .from("focus_sessions")
        .select("id, task_id, module_code, started_at, ended_at, planned_minutes, actual_minutes, completed, interruption_count, duration_seconds, interrupted")
        .eq("user_id", userId)
        .gte("started_at", historyStart)
        .order("started_at", { ascending: false }),
      ctx.supabase
        .from("study_insight_reports")
        .select("user_id, report, source_signature, generated_at, valid_until, model_provider, model_name")
        .eq("user_id", userId)
        .maybeSingle()
    ]);

    if (tasksResult.error || sessionsResult.error) {
      return Response.json(
        { error: "The Study Oracle could not load task and focus history." },
        { status: 500 }
      );
    }
    if (cachedResult.error) {
      return Response.json(
        { error: "The Study Oracle cache is unavailable. Apply the Study Oracle database migration." },
        { status: 500 }
      );
    }

    const tasks = (tasksResult.data ?? []) as OracleTaskRow[];
    const sessions = (sessionsResult.data ?? []) as OracleFocusSessionRow[];
    const cached = (cachedResult.data ?? null) as CachedReportRow | null;
    const sourceSignature = createSourceSignature(tasks, sessions);

    if (
      cached &&
      cached.source_signature === sourceSignature &&
      new Date(cached.valid_until).getTime() > now.getTime()
    ) {
      return Response.json({ report: cached.report, cached: true });
    }

    const history: OracleHistorySummary = {
      taskCount: tasks.length,
      sessionCount: sessions.length,
      windowDays: historyWindowDays
    };
    const evidence = buildStudyOracleEvidence({
      tasks,
      sessions,
      now,
      timezoneOffsetMinutes
    });

    if (evidence.length === 0) {
      const report = createCollectingReport(history, now.toISOString());
      const cacheError = await saveReport(
        ctx.supabase,
        userId,
        report,
        sourceSignature,
        "none",
        null,
        collectingCacheHours
      );
      if (cacheError) {
        return Response.json({ error: cacheError }, { status: 500 });
      }
      return Response.json({ report, cached: false });
    }

    const geminiApiKey = Deno.env.get("GEMINI_API_KEY");
    if (!geminiApiKey) {
      if (cached) return Response.json({ report: cached.report, cached: true, stale: true });
      return Response.json(
        { error: "The Study Oracle is not configured. Add GEMINI_API_KEY to Supabase project secrets." },
        { status: 503 }
      );
    }

    try {
      const generated = await generateGeminiInsights(geminiApiKey, evidence, history);
      const modelInsights = validateModelInsights(generated.value, evidence);
      const report = createReadyReport(modelInsights, evidence, history, now.toISOString(), generated.model);
      const cacheError = await saveReport(
        ctx.supabase,
        userId,
        report,
        sourceSignature,
        "gemini",
        generated.model,
        readyCacheHours
      );
      if (cacheError) {
        return Response.json({ error: cacheError }, { status: 500 });
      }
      return Response.json({ report, cached: false });
    } catch (error) {
      const diagnostic = classifyGeminiError(error);
      console.error("Study Oracle generation failed", {
        diagnostic,
        message: error instanceof Error ? error.message : "Unknown error"
      });
      if (cached) return Response.json({ report: cached.report, cached: true, stale: true });
      return Response.json(
        { error: geminiDiagnosticMessage(diagnostic, error), diagnostic },
        { status: 502 }
      );
    }
  })
} satisfies Deno.ServeDefaultExport;

async function generateGeminiInsights(
  apiKey: string,
  evidence: ReturnType<typeof buildStudyOracleEvidence>,
  history: OracleHistorySummary
) {
  let preferredError: unknown;

  for (const model of studyOracleModels) {
    try {
      return {
        value: await requestGeminiInsights(apiKey, model, evidence, history),
        model
      };
    } catch (error) {
      if (!isRetryableModelError(error)) throw error;
      if (preferredError === undefined || !(error instanceof GeminiApiError && error.statusCode === 404)) {
        preferredError = error;
      }
      console.warn("Study Oracle model unavailable; trying fallback", {
        model,
        status: error instanceof GeminiApiError ? error.statusCode : "network"
      });
    }
  }

  throw preferredError ?? new Error("No Gemini model was available.");
}

async function requestGeminiInsights(
  apiKey: string,
  model: string,
  evidence: ReturnType<typeof buildStudyOracleEvidence>,
  history: OracleHistorySummary
) {
  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
    {
    method: "POST",
    signal: AbortSignal.timeout(geminiTimeoutMs),
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": apiKey
    },
    body: JSON.stringify({
      contents: [{
        role: "user",
        parts: [{ text: buildStudyOraclePrompt(evidence, history) }]
      }],
      generationConfig: {
        maxOutputTokens: 800,
        responseMimeType: "application/json"
      }
    })
    }
  );

  const responseText = await response.text();
  let data: GeminiInteractionResponse = {};
  try {
    data = JSON.parse(responseText) as GeminiInteractionResponse;
  } catch {
    if (response.ok) throw new Error("Gemini returned a non-JSON response.");
  }
  if (!response.ok) {
    throw new GeminiApiError(
      response.status,
      data.error?.status ?? null,
      data.error?.message || `Gemini request failed with status ${response.status}.`
    );
  }
  const outputText = data.candidates?.[0]?.content?.parts
    ?.map((part) => part.text ?? "")
    .join("")
    .trim();
  if (!outputText) {
    const reason = data.promptFeedback?.blockReason ??
      data.candidates?.[0]?.finishMessage ??
      data.candidates?.[0]?.finishReason;
    throw new Error(`Gemini returned no structured response${reason ? ` (${reason})` : ""}.`);
  }
  return JSON.parse(outputText) as unknown;
}

function isRetryableModelError(error: unknown) {
  if (error instanceof TypeError) return true;
  return error instanceof GeminiApiError && [404, 429, 500, 502, 503, 504].includes(error.statusCode);
}

async function saveReport(
  supabase: SupabaseClient,
  userId: string,
  report: StudyOracleReport,
  sourceSignature: string,
  provider: string,
  model: string | null,
  cacheHours: number
) {
  const generatedAt = new Date(report.generatedAt);
  const validUntil = new Date(generatedAt.getTime() + cacheHours * 60 * 60 * 1000).toISOString();
  const { error } = await supabase.from("study_insight_reports").upsert({
    user_id: userId,
    report,
    source_signature: sourceSignature,
    generated_at: report.generatedAt,
    valid_until: validUntil,
    model_provider: provider,
    model_name: model,
    prompt_version: 1,
    updated_at: new Date().toISOString()
  });

  return error ? "The Study Oracle generated a report but could not cache it." : null;
}

async function readPayload(req: Request): Promise<RequestPayload> {
  try {
    const value = await req.json();
    return typeof value === "object" && value !== null ? value as RequestPayload : {};
  } catch {
    return {};
  }
}

function normalizeTimezoneOffset(value: unknown) {
  return typeof value === "number" && Number.isFinite(value) && value >= -840 && value <= 840
    ? Math.round(value)
    : 0;
}

function getAuthenticatedUserId(claims: unknown) {
  if (typeof claims !== "object" || claims === null) return null;
  const record = claims as Record<string, unknown>;
  if (typeof record.sub === "string") return record.sub;
  if (typeof record.id === "string") return record.id;
  return null;
}

function classifyGeminiError(error: unknown): GeminiDiagnostic {
  const message = error instanceof Error ? error.message.toLowerCase() : "";
  if (error instanceof DOMException && error.name === "TimeoutError") return "provider_timeout";
  if (error instanceof GeminiApiError) {
    if (error.statusCode === 401) return "api_key_rejected";
    if (error.statusCode === 429) return "quota_unavailable";
    if (error.statusCode === 403) return "billing_or_region";
    if ([400, 404, 422].includes(error.statusCode)) return "request_rejected";
  }
  if (message.includes("api key") || message.includes("unauthenticated")) return "api_key_rejected";
  if (message.includes("quota") || message.includes("resource exhausted") || message.includes("429")) {
    return "quota_unavailable";
  }
  if (message.includes("failed precondition") || message.includes("billing") || message.includes("region")) {
    return "billing_or_region";
  }
  if (
    message.includes("invalid report") ||
    message.includes("response") ||
    message.includes("insight") ||
    message.includes("json") ||
    message.includes("evidence")
  ) {
    return "invalid_response";
  }
  if (
    message.includes("status 400") ||
    message.includes("status 403") ||
    message.includes("status 404") ||
    message.includes("not found") ||
    message.includes("unsupported") ||
    message.includes("invalid argument")
  ) {
    return "request_rejected";
  }
  return "provider_unavailable";
}

function geminiDiagnosticMessage(diagnostic: GeminiDiagnostic, error?: unknown) {
  switch (diagnostic) {
    case "api_key_rejected":
      return "The Gemini API key was rejected. Replace GEMINI_API_KEY in Supabase secrets.";
    case "quota_unavailable":
      return "The Gemini API quota is currently unavailable for this key.";
    case "billing_or_region":
      return "Gemini API access is unavailable for this project, billing setup, or region.";
    case "request_rejected":
      if (error instanceof GeminiApiError) {
        const providerStatus = error.providerStatus ? ` (${error.providerStatus})` : "";
        return `Gemini rejected the Study Oracle request: HTTP ${error.statusCode}${providerStatus}.`;
      }
      return "Gemini rejected the Study Oracle request configuration.";
    case "invalid_response":
      return "Gemini returned an answer that failed Study Oracle verification.";
    case "provider_timeout":
      return "Gemini took too long to answer. Try again later.";
    default: {
      if (error instanceof GeminiApiError) {
        const providerStatus = error.providerStatus ? ` (${error.providerStatus})` : "";
        return `Gemini returned HTTP ${error.statusCode}${providerStatus}.`;
      }
      if (error instanceof TypeError) {
        return "The Supabase function could not establish a connection to Gemini.";
      }
      return "The Gemini service could not complete the Study Oracle report.";
    }
  }
}
