export type StudyOracleInsightCategory =
  | "focus_time"
  | "module_balance"
  | "workload_pattern"
  | "consistency"
  | "interruptions"
  | "planning_accuracy";

export type StudyOracleInsight = {
  id: string;
  category: StudyOracleInsightCategory;
  tone: "positive" | "neutral" | "warning";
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
  history: {
    taskCount: number;
    sessionCount: number;
    windowDays: number;
  };
  insights: StudyOracleInsight[];
  collectingMessage: string | null;
};
