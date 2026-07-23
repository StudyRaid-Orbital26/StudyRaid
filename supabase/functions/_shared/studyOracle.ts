export type OracleInsightCategory =
  | "focus_time"
  | "module_balance"
  | "workload_pattern"
  | "consistency"
  | "interruptions"
  | "planning_accuracy";

export type OracleInsightTone = "positive" | "neutral" | "warning";

export type OracleTaskRow = {
  id: string;
  module_code: string;
  deadline_at: string;
  estimated_minutes: number;
  priority: string;
  status: string;
  completed_at: string | null;
  rescheduled_count: number;
  created_at: string;
};

export type OracleFocusSessionRow = {
  id: string;
  task_id: string | null;
  module_code: string | null;
  started_at: string;
  ended_at: string | null;
  planned_minutes: number | null;
  actual_minutes: number | null;
  completed: boolean | null;
  interruption_count: number | null;
  duration_seconds: number | null;
  interrupted: boolean | null;
};

export type OracleEvidence = {
  id: string;
  category: OracleInsightCategory;
  tone: OracleInsightTone;
  statement: string;
  confidence: "medium" | "high";
};

export type OracleHistorySummary = {
  taskCount: number;
  sessionCount: number;
  windowDays: number;
};

export type StudyOracleInsight = {
  id: string;
  category: OracleInsightCategory;
  tone: OracleInsightTone;
  title: string;
  message: string;
  evidence: string[];
  confidence: "medium" | "high";
};

export type StudyOracleReport = {
  version: 1;
  status: "ready" | "collecting";
  generatedAt: string;
  model: string | null;
  history: OracleHistorySummary;
  insights: StudyOracleInsight[];
  collectingMessage: string | null;
};

type EvidenceInput = {
  tasks: OracleTaskRow[];
  sessions: OracleFocusSessionRow[];
  now?: Date;
  timezoneOffsetMinutes?: number;
};

type ModelInsight = {
  category: OracleInsightCategory;
  tone: OracleInsightTone;
  title: string;
  message: string;
  evidenceRefs: string[];
};

const categories: OracleInsightCategory[] = [
  "focus_time",
  "module_balance",
  "workload_pattern",
  "consistency",
  "interruptions",
  "planning_accuracy"
];

const tones: OracleInsightTone[] = ["positive", "neutral", "warning"];
const dayMs = 24 * 60 * 60 * 1000;

export function buildStudyOracleEvidence({
  tasks,
  sessions,
  now = new Date(),
  timezoneOffsetMinutes = 0
}: EvidenceInput): OracleEvidence[] {
  const evidence: OracleEvidence[] = [];
  const taskModules = new Map(tasks.map((task) => [task.id, normalizeModule(task.module_code)]));
  const normalizedSessions = sessions
    .map((session) => ({
      ...session,
      minutes: getSessionMinutes(session),
      moduleCode: normalizeModule(
        session.module_code ?? (session.task_id ? taskModules.get(session.task_id) : null)
      ),
      interruptions: getInterruptionCount(session),
      localStartedAt: shiftToLocalTime(session.started_at, timezoneOffsetMinutes)
    }))
    .filter((session) => session.minutes > 0 && Number.isFinite(session.localStartedAt.getTime()));

  const workloadEvidence = buildWorkloadEvidence(tasks, now);
  if (workloadEvidence) evidence.push(workloadEvidence);

  if (normalizedSessions.length >= 2) {
    const focusTimeEvidence = buildFocusTimeEvidence(normalizedSessions);
    if (focusTimeEvidence) evidence.push(focusTimeEvidence);

    const interruptionEvidence = buildInterruptionEvidence(normalizedSessions);
    if (interruptionEvidence) evidence.push(interruptionEvidence);

    const planningEvidence = buildPlanningEvidence(normalizedSessions);
    if (planningEvidence) evidence.push(planningEvidence);

    const weekStart = startOfLocalWeek(shiftDate(now, timezoneOffsetMinutes));
    const moduleEvidence = buildModuleBalanceEvidence(normalizedSessions, weekStart);
    if (moduleEvidence) evidence.push(moduleEvidence);

    const consistencyEvidence = buildConsistencyEvidence(normalizedSessions, weekStart);
    if (consistencyEvidence) evidence.push(consistencyEvidence);
  }

  return evidence;
}

export function buildStudyOraclePrompt(evidence: OracleEvidence[], history: OracleHistorySummary) {
  return [
    "Create a concise Study Oracle report from the verified evidence below.",
    "The Study Oracle explains historical study patterns. It never ranks individual tasks and never tells the student which task to do next.",
    "Use restrained dungeon-guide language: clear academic language with only subtle words such as campaign, pattern, balance, or pressure.",
    "Do not use emojis, chatbot greetings, praise, exclamation marks, markdown, or decorative symbols.",
    "Do not add quantities or statistics to title or message. Exact numbers are displayed separately from verified evidence.",
    "Do not mention task titles. Do not say recommended task, next task, start a raid, or work on a task next.",
    "Return one to three distinct insights. Each insight must cite one or two supplied evidence IDs and match their category.",
    "Return only JSON in this exact shape: {\"insights\":[{\"category\":\"focus_time|module_balance|workload_pattern|consistency|interruptions|planning_accuracy\",\"tone\":\"positive|neutral|warning\",\"title\":\"string\",\"message\":\"string\",\"evidenceRefs\":[\"supplied-evidence-id\"]}]}",
    "Order insights by importance, with credible workload warnings before neutral observations.",
    `History summary: ${JSON.stringify(history)}`,
    `Verified evidence: ${JSON.stringify(evidence)}`
  ].join("\n");
}

export function validateModelInsights(value: unknown, evidence: OracleEvidence[]): ModelInsight[] {
  if (!isRecord(value) || !Array.isArray(value.insights)) {
    throw new Error("Gemini response did not contain an insights array.");
  }

  if (value.insights.length < 1 || value.insights.length > 3) {
    throw new Error("Gemini response must contain one to three insights.");
  }

  const evidenceById = new Map(evidence.map((item) => [item.id, item]));
  const seenCategories = new Set<OracleInsightCategory>();

  return value.insights.map((item, index) => {
    if (!isRecord(item)) throw new Error(`Insight ${index + 1} was not an object.`);

    const category = item.category;
    const tone = item.tone;
    const title = typeof item.title === "string" ? item.title.trim() : "";
    const message = typeof item.message === "string" ? item.message.trim() : "";
    const evidenceRefs = Array.isArray(item.evidenceRefs)
      ? item.evidenceRefs.filter((ref): ref is string => typeof ref === "string")
      : [];

    if (!categories.includes(category as OracleInsightCategory)) {
      throw new Error(`Insight ${index + 1} used an unsupported category.`);
    }
    if (!tones.includes(tone as OracleInsightTone)) {
      throw new Error(`Insight ${index + 1} used an unsupported tone.`);
    }
    if (title.length < 5 || title.length > 70 || message.length < 10 || message.length > 280) {
      throw new Error(`Insight ${index + 1} exceeded the allowed text length.`);
    }
    if (containsEmoji(title) || containsEmoji(message) || containsForbiddenTaskRecommendation(`${title} ${message}`)) {
      throw new Error(`Insight ${index + 1} crossed the Study Oracle product boundary.`);
    }
    if (containsStandaloneQuantity(`${title} ${message}`)) {
      throw new Error(`Insight ${index + 1} placed unverified quantities in generated text.`);
    }
    if (evidenceRefs.length < 1 || evidenceRefs.length > 2 || evidenceRefs.length !== new Set(evidenceRefs).size) {
      throw new Error(`Insight ${index + 1} used invalid evidence references.`);
    }

    const typedCategory = category as OracleInsightCategory;
    if (seenCategories.has(typedCategory)) {
      throw new Error("Gemini returned duplicate insight categories.");
    }
    seenCategories.add(typedCategory);

    evidenceRefs.forEach((reference) => {
      const fact = evidenceById.get(reference);
      if (!fact || fact.category !== typedCategory) {
        throw new Error(`Insight ${index + 1} cited unsupported evidence.`);
      }
    });

    return {
      category: typedCategory,
      tone: tone as OracleInsightTone,
      title,
      message,
      evidenceRefs
    };
  });
}

export function createReadyReport(
  modelInsights: ModelInsight[],
  evidence: OracleEvidence[],
  history: OracleHistorySummary,
  generatedAt: string,
  model: string
): StudyOracleReport {
  const evidenceById = new Map(evidence.map((item) => [item.id, item]));

  return {
    version: 1,
    status: "ready",
    generatedAt,
    model,
    history,
    collectingMessage: null,
    insights: modelInsights.map((insight, index) => {
      const citedEvidence = insight.evidenceRefs
        .map((reference) => evidenceById.get(reference))
        .filter((item): item is OracleEvidence => Boolean(item));
      const confidence = citedEvidence.every((item) => item.confidence === "high") ? "high" : "medium";

      return {
        id: `${insight.category}-${index + 1}`,
        category: insight.category,
        tone: insight.tone,
        title: insight.title,
        message: insight.message,
        evidence: citedEvidence.map((item) => item.statement),
        confidence
      };
    })
  };
}

export function createCollectingReport(
  history: OracleHistorySummary,
  generatedAt: string
): StudyOracleReport {
  return {
    version: 1,
    status: "collecting",
    generatedAt,
    model: null,
    history,
    insights: [],
    collectingMessage:
      "Add at least two focus sessions or enough task history for the Study Oracle to identify a reliable pattern."
  };
}

export function createSourceSignature(tasks: OracleTaskRow[], sessions: OracleFocusSessionRow[]) {
  const taskSource = [...tasks]
    .sort((left, right) => left.id.localeCompare(right.id))
    .map((task) => [
      task.id,
      task.module_code,
      task.deadline_at,
      task.estimated_minutes,
      task.priority,
      task.status,
      task.completed_at,
      task.rescheduled_count
    ].join("|"));
  const sessionSource = [...sessions]
    .sort((left, right) => left.id.localeCompare(right.id))
    .map((session) => [
      session.id,
      session.task_id,
      session.module_code,
      session.started_at,
      session.ended_at,
      session.planned_minutes,
      session.actual_minutes,
      session.completed,
      session.interruption_count,
      session.duration_seconds,
      session.interrupted
    ].join("|"));

  return fnv1a([...taskSource, ...sessionSource].join("\n"));
}

function buildWorkloadEvidence(tasks: OracleTaskRow[], now: Date): OracleEvidence | null {
  const modules = new Map<string, { overdue: number; dueSoon: number; rescheduled: number; active: number }>();
  const sevenDaysFromNow = now.getTime() + 7 * dayMs;

  tasks.forEach((task) => {
    const completed = task.status === "completed" || Boolean(task.completed_at);
    if (completed) return;
    const moduleCode = normalizeModule(task.module_code);
    if (!moduleCode) return;

    const current = modules.get(moduleCode) ?? { overdue: 0, dueSoon: 0, rescheduled: 0, active: 0 };
    const deadline = new Date(task.deadline_at).getTime();
    current.active += 1;
    if (Number.isFinite(deadline) && deadline < now.getTime()) current.overdue += 1;
    else if (Number.isFinite(deadline) && deadline <= sevenDaysFromNow) current.dueSoon += 1;
    current.rescheduled += Math.max(0, task.rescheduled_count ?? 0);
    modules.set(moduleCode, current);
  });

  const riskiest = Array.from(modules.entries())
    .filter(([, counts]) => counts.active >= 2 && (counts.overdue > 0 || counts.dueSoon >= 2))
    .sort((left, right) => workloadScore(right[1]) - workloadScore(left[1]))[0];
  if (!riskiest) return null;

  const [moduleCode, counts] = riskiest;
  const details = [
    counts.overdue > 0 ? `${counts.overdue} overdue` : null,
    counts.dueSoon > 0 ? `${counts.dueSoon} due within 7 days` : null,
    counts.rescheduled > 0 ? `${counts.rescheduled} total reschedules` : null
  ].filter(Boolean).join(", ");

  return {
    id: `workload-${moduleCode.toLowerCase()}`,
    category: "workload_pattern",
    tone: "warning",
    statement: `${moduleCode} has the strongest workload pressure: ${details}.`,
    confidence: counts.active >= 3 ? "high" : "medium"
  };
}

function buildFocusTimeEvidence(
  sessions: Array<OracleFocusSessionRow & { minutes: number; interruptions: number; localStartedAt: Date }>
): OracleEvidence | null {
  const buckets = new Map<string, { sessions: number; minutes: number; interruptions: number }>();

  sessions.forEach((session) => {
    const period = getTimePeriod(session.localStartedAt.getUTCHours());
    const current = buckets.get(period) ?? { sessions: 0, minutes: 0, interruptions: 0 };
    current.sessions += 1;
    current.minutes += session.minutes;
    current.interruptions += session.interruptions;
    buckets.set(period, current);
  });

  const best = Array.from(buckets.entries())
    .filter(([, values]) => values.sessions >= 2)
    .sort((left, right) => focusPeriodScore(right[1]) - focusPeriodScore(left[1]))[0];
  if (!best) return null;

  const [period, values] = best;
  const averageMinutes = Math.round(values.minutes / values.sessions);
  const averageInterruptions = roundOne(values.interruptions / values.sessions);

  return {
    id: `focus-period-${period}`,
    category: "focus_time",
    tone: averageInterruptions <= 0.5 ? "positive" : "neutral",
    statement: `${capitalize(period)} sessions average ${averageMinutes} focused minutes and ${averageInterruptions} interruptions across ${values.sessions} sessions.`,
    confidence: values.sessions >= 3 ? "high" : "medium"
  };
}

function buildInterruptionEvidence(
  sessions: Array<OracleFocusSessionRow & { minutes: number; interruptions: number }>
): OracleEvidence {
  const totalInterruptions = sessions.reduce((total, session) => total + session.interruptions, 0);
  const zeroInterruptionSessions = sessions.filter((session) => session.interruptions === 0).length;
  const average = roundOne(totalInterruptions / sessions.length);
  const zeroRate = Math.round((zeroInterruptionSessions / sessions.length) * 100);

  return {
    id: "interruption-pattern",
    category: "interruptions",
    tone: average >= 1 ? "warning" : zeroRate >= 67 ? "positive" : "neutral",
    statement: `${zeroRate}% of ${sessions.length} recent sessions were interruption-free, averaging ${average} interruptions per session.`,
    confidence: sessions.length >= 3 ? "high" : "medium"
  };
}

function buildPlanningEvidence(
  sessions: Array<OracleFocusSessionRow & { minutes: number }>
): OracleEvidence | null {
  const eligible = sessions.filter(
    (session) => typeof session.planned_minutes === "number" && session.planned_minutes > 0 && session.minutes > 0
  );
  if (eligible.length < 2) return null;

  const averagePlanned = eligible.reduce((total, session) => total + (session.planned_minutes ?? 0), 0) / eligible.length;
  const averageActual = eligible.reduce((total, session) => total + session.minutes, 0) / eligible.length;
  const difference = Math.round(averageActual - averagePlanned);
  const differenceRatio = averagePlanned > 0 ? Math.abs(difference) / averagePlanned : 0;
  if (differenceRatio < 0.15 && Math.abs(difference) < 8) return null;

  return {
    id: "planning-accuracy",
    category: "planning_accuracy",
    tone: "neutral",
    statement: difference > 0
      ? `Across ${eligible.length} sessions, actual focus time averaged ${Math.abs(difference)} minutes longer than planned.`
      : `Across ${eligible.length} sessions, actual focus time averaged ${Math.abs(difference)} minutes shorter than planned.`,
    confidence: eligible.length >= 3 ? "high" : "medium"
  };
}

function buildModuleBalanceEvidence(
  sessions: Array<OracleFocusSessionRow & { minutes: number; moduleCode?: string | null; localStartedAt: Date }>,
  weekStart: Date
): OracleEvidence | null {
  const weekEnd = new Date(weekStart.getTime() + 7 * dayMs);
  const weeklySessions = sessions.filter(
    (session) => session.localStartedAt >= weekStart && session.localStartedAt < weekEnd && session.moduleCode
  );
  if (weeklySessions.length < 2) return null;

  const moduleMinutes = new Map<string, number>();
  weeklySessions.forEach((session) => {
    const moduleCode = session.moduleCode as string;
    moduleMinutes.set(moduleCode, (moduleMinutes.get(moduleCode) ?? 0) + session.minutes);
  });
  const totalMinutes = Array.from(moduleMinutes.values()).reduce((total, minutes) => total + minutes, 0);
  const top = Array.from(moduleMinutes.entries()).sort((left, right) => right[1] - left[1])[0];
  if (!top || totalMinutes <= 0) return null;

  const percentage = Math.round((top[1] / totalMinutes) * 100);
  if (percentage < 50) return null;

  return {
    id: `module-balance-${top[0].toLowerCase()}`,
    category: "module_balance",
    tone: percentage >= 70 ? "warning" : "neutral",
    statement: `${top[0]} represents ${percentage}% of this week's ${totalMinutes} focused minutes across ${weeklySessions.length} sessions.`,
    confidence: weeklySessions.length >= 3 ? "high" : "medium"
  };
}

function buildConsistencyEvidence(
  sessions: Array<OracleFocusSessionRow & { localStartedAt: Date }>,
  weekStart: Date
): OracleEvidence | null {
  const previousWeekStart = new Date(weekStart.getTime() - 7 * dayMs);
  const previous = sessions.filter(
    (session) => session.localStartedAt >= previousWeekStart && session.localStartedAt < weekStart
  );
  const current = sessions.filter(
    (session) => session.localStartedAt >= weekStart && session.localStartedAt < new Date(weekStart.getTime() + 7 * dayMs)
  );
  if (previous.length < 2 || current.length < 2) return null;

  const difference = current.length - previous.length;
  if (difference === 0) return null;

  return {
    id: "weekly-consistency",
    category: "consistency",
    tone: difference > 0 ? "positive" : "warning",
    statement: `This week has ${current.length} recorded focus sessions compared with ${previous.length} last week.`,
    confidence: current.length >= 3 && previous.length >= 3 ? "high" : "medium"
  };
}

function getSessionMinutes(session: OracleFocusSessionRow) {
  if (typeof session.actual_minutes === "number" && session.actual_minutes > 0) {
    return Math.round(session.actual_minutes);
  }
  if (typeof session.duration_seconds === "number" && session.duration_seconds > 0) {
    return Math.round(session.duration_seconds / 60);
  }
  if (session.started_at && session.ended_at) {
    const duration = new Date(session.ended_at).getTime() - new Date(session.started_at).getTime();
    return duration > 0 ? Math.round(duration / 60000) : 0;
  }
  return 0;
}

function getInterruptionCount(session: OracleFocusSessionRow) {
  if (typeof session.interruption_count === "number" && session.interruption_count >= 0) {
    return session.interruption_count;
  }
  return session.interrupted ? 1 : 0;
}

function shiftToLocalTime(timestamp: string, timezoneOffsetMinutes: number) {
  const date = new Date(timestamp);
  return new Date(date.getTime() - timezoneOffsetMinutes * 60000);
}

function shiftDate(date: Date, timezoneOffsetMinutes: number) {
  return new Date(date.getTime() - timezoneOffsetMinutes * 60000);
}

function startOfLocalWeek(localNow: Date) {
  const start = new Date(localNow);
  start.setUTCHours(0, 0, 0, 0);
  const day = start.getUTCDay();
  start.setUTCDate(start.getUTCDate() - (day === 0 ? 6 : day - 1));
  return start;
}

function getTimePeriod(hour: number) {
  if (hour >= 5 && hour < 12) return "morning";
  if (hour >= 12 && hour < 17) return "afternoon";
  if (hour >= 17 && hour < 21) return "evening";
  return "night";
}

function focusPeriodScore(values: { sessions: number; minutes: number; interruptions: number }) {
  return values.minutes / values.sessions - (values.interruptions / values.sessions) * 12;
}

function workloadScore(values: { overdue: number; dueSoon: number; rescheduled: number }) {
  return values.overdue * 5 + values.dueSoon * 2 + Math.min(values.rescheduled, 4);
}

function normalizeModule(value: string | null | undefined) {
  const normalized = value?.trim().toUpperCase();
  return normalized || null;
}

function containsForbiddenTaskRecommendation(value: string) {
  return /recommended task|next task|work on .+ next|start (?:a )?raid|prepare (?:a )?raid/i.test(value);
}

function containsEmoji(value: string) {
  return /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u.test(value);
}

function containsStandaloneQuantity(value: string) {
  return /(?:^|[^A-Za-z])\d+(?:\.\d+)?%?(?:$|[^A-Za-z])/i.test(value);
}

function roundOne(value: number) {
  return Math.round(value * 10) / 10;
}

function capitalize(value: string) {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function fnv1a(value: string) {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(16).padStart(8, "0");
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
