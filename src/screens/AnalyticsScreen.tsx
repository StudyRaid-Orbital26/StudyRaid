import { useCallback, useEffect, useMemo, useState } from "react";
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from "react-native";

import { supabase } from "../../lib/supabase";
import { AnalyticsSummaryCard } from "../components/AnalyticsSummaryCard";
import { AppLogo } from "../components/AppLogo";
import { DecorativeRail } from "../components/DecorativeRail";
import { FocusConsistencyCard } from "../components/FocusConsistencyCard";
import { ModuleBreakdownCard } from "../components/ModuleBreakdownCard";
import { PrimaryButton } from "../components/PrimaryButton";
import { SectionBanner } from "../components/SectionBanner";
import { SectionDivider } from "../components/SectionDivider";
import { StudyOracleCard } from "../components/StudyOracleCard";
import { TaskCompletionCard } from "../components/TaskCompletionCard";
import { WeeklyStudyChart } from "../components/WeeklyStudyChart";
import { XpBar } from "../components/XpBar";
import { colors } from "../theme/colors";
import type { FocusSession } from "../types/focusSession";
import type { UserProgress } from "../types/raid";
import type { StudyOracleReport } from "../types/studyOracle";
import type { Task } from "../types/task";
import { buildProductivityAnalytics, formatMinutes } from "../utils/analytics";

type AnalyticsScreenProps = {
  userId: string;
  username: string;
  studyOracleReport: StudyOracleReport | null;
  studyOracleLoading: boolean;
  studyOracleError: string;
};

type FocusSessionRow = Partial<FocusSession> & {
  id: string;
  user_id: string;
  started_at: string;
  created_at: string;
};

export function AnalyticsScreen({
  userId,
  username,
  studyOracleReport,
  studyOracleLoading,
  studyOracleError
}: AnalyticsScreenProps) {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [sessions, setSessions] = useState<FocusSession[]>([]);
  const [userProgress, setUserProgress] = useState<UserProgress | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  const loadAnalyticsData = useCallback(async () => {
    setLoading(true);
    setErrorMessage("");

    const [tasksResult, sessionsResult, progressResult] = await Promise.all([
      supabase
        .from("tasks")
        .select("id, user_id, title, module_code, deadline_at, estimated_minutes, priority, status, created_at, completed_at, rescheduled_count")
        .eq("user_id", userId)
        .order("deadline_at", { ascending: true }),
      supabase
        .from("focus_sessions")
        .select("*")
        .eq("user_id", userId)
        .order("started_at", { ascending: false }),
      supabase
        .from("user_progress")
        .select("user_id, total_xp, level, current_streak, longest_streak, last_study_date, updated_at")
        .eq("user_id", userId)
        .maybeSingle()
    ]);

    if (tasksResult.error || sessionsResult.error) {
      setErrorMessage("We could not load your analytics right now. Please try again.");
      setTasks([]);
      setSessions([]);
    } else {
      setTasks((tasksResult.data ?? []) as Task[]);
      setSessions(((sessionsResult.data ?? []) as FocusSessionRow[]).map(normalizeFocusSession));
      setUserProgress(progressResult.data ? (progressResult.data as UserProgress) : null);
    }

    setLoading(false);
  }, [userId]);

  useEffect(() => {
    void loadAnalyticsData();
  }, [loadAnalyticsData]);

  const analytics = useMemo(() => buildProductivityAnalytics(tasks, sessions), [sessions, tasks]);
  const hasTasks = tasks.length > 0;
  const hasSessions = sessions.length > 0;

  return (
    <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      <View style={styles.header}>
        <AppLogo compact />
        <PrimaryButton loading={loading} onPress={loadAnalyticsData} title="Refresh" variant="secondary" />
      </View>

      <View style={styles.hero}>
        <Text style={styles.heroUsername}>{username}</Text>
        {userProgress ? (
          <XpBar dark level={userProgress.level} totalXp={userProgress.total_xp} showNumbers />
        ) : null}
      </View>

      <DecorativeRail />

      {loading ? (
        <View style={styles.stateBox}>
          <ActivityIndicator color={colors.teal} />
          <Text style={styles.stateText}>Loading analytics...</Text>
        </View>
      ) : null}

      {!loading && errorMessage ? (
        <View style={styles.errorBox}>
          <Text style={styles.errorTitle}>Analytics unavailable</Text>
          <Text style={styles.errorText}>{errorMessage}</Text>
        </View>
      ) : null}

      {!loading && !errorMessage ? (
        <>
          <SectionBanner title="Overview" />
          <View style={styles.summaryGrid}>
            <AnalyticsSummaryCard label="Today" value={formatMinutes(analytics.totals.todayMinutes)} helper="study time" />
            <AnalyticsSummaryCard label="This week" value={formatMinutes(analytics.totals.weekMinutes)} helper="study time" />
            <AnalyticsSummaryCard label="Completed" value={`${analytics.taskCompletion.completed}`} helper="tasks" />
            <AnalyticsSummaryCard
              label="Focus sessions"
              value={`${analytics.focusConsistency.sessionsThisWeek}`}
              helper="this week"
            />
          </View>

          <StudyOracleCard
            errorMessage={studyOracleError}
            loading={studyOracleLoading}
            report={studyOracleReport}
          />

          {!hasSessions ? (
            <View style={styles.emptyBanner}>
              <Text style={styles.emptyTitle}>No focus data yet</Text>
              <Text style={styles.emptyText}>Complete a focus session to see your study analytics.</Text>
            </View>
          ) : null}

          <SectionDivider />
          <SectionBanner title="Module Breakdown" />
          <ModuleBreakdownCard modules={analytics.moduleEffort} />
          <SectionDivider />
          <SectionBanner title="Task Progress" />
          <TaskCompletionCard hasTasks={hasTasks} stats={analytics.taskCompletion} />
          <WeeklyStudyChart data={analytics.weeklyTrend} />
          <FocusConsistencyCard
            consistency={analytics.focusConsistency}
            hasSessions={hasSessions}
          />
          <View style={styles.interruptionCard}>
            <Text style={styles.cardTitle}>Interruption Insights</Text>
            {!hasSessions ? (
              <Text style={styles.emptyText}>Focus session interruptions will appear here.</Text>
            ) : (
              <View style={styles.insightRows}>
                <InsightRow
                  label="Interruption-free sessions"
                  value={`${analytics.interruptions.zeroInterruptionRate}%`}
                />
                <InsightRow
                  label="Average per session"
                  value={`${analytics.interruptions.averageInterruptionsPerSession}`}
                />
                <InsightRow
                  label="Most interrupted module"
                  value={analytics.interruptions.mostInterruptedModule ?? "No module yet"}
                />
              </View>
            )}
          </View>
        </>
      ) : null}
    </ScrollView>
  );
}

function InsightRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.insightRow}>
      <Text style={styles.insightLabel}>{label}</Text>
      <Text style={styles.insightValue}>{value}</Text>
    </View>
  );
}

function normalizeFocusSession(row: FocusSessionRow): FocusSession {
  return {
    id: row.id,
    user_id: row.user_id,
    task_id: row.task_id ?? null,
    module_code: row.module_code ?? null,
    started_at: row.started_at,
    ended_at: row.ended_at ?? null,
    planned_minutes: row.planned_minutes ?? null,
    actual_minutes: row.actual_minutes ?? null,
    completed: row.completed ?? null,
    interruption_count: row.interruption_count ?? null,
    duration_seconds: row.duration_seconds ?? null,
    interrupted: row.interrupted ?? null,
    created_at: row.created_at
  };
}

const styles = StyleSheet.create({
  container: {
    gap: 14,
    padding: 20,
    paddingBottom: 40
  },
  header: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between"
  },
  hero: {
    backgroundColor: colors.surfaceSoft,
    borderColor: colors.gold,
    borderRadius: 8,
    borderWidth: 1,
    padding: 18
  },
  heroUsername: {
    color: "#ffffff",
    fontSize: 19,
    fontWeight: "800",
    marginBottom: 2
  },
  stateBox: {
    alignItems: "center",
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: "row",
    gap: 10,
    justifyContent: "center",
    padding: 16
  },
  stateText: {
    color: colors.textMuted,
    fontSize: 14,
    fontWeight: "700"
  },
  errorBox: {
    backgroundColor: colors.dangerSoft,
    borderColor: colors.danger,
    borderRadius: 8,
    borderWidth: 1,
    padding: 16
  },
  errorTitle: {
    color: colors.danger,
    fontSize: 16,
    fontWeight: "800",
    marginBottom: 5
  },
  errorText: {
    color: colors.navy,
    fontSize: 14,
    lineHeight: 20
  },
  summaryGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10
  },
  emptyBanner: {
    backgroundColor: colors.surfaceSoft,
    borderColor: colors.borderStrong,
    borderRadius: 8,
    borderWidth: 1,
    padding: 16
  },
  emptyTitle: {
    color: colors.navy,
    fontSize: 17,
    fontWeight: "800",
    marginBottom: 5
  },
  emptyText: {
    color: colors.navyMuted,
    fontSize: 14,
    lineHeight: 20
  },
  cardTitle: {
    color: colors.text,
    fontSize: 18,
    fontWeight: "800",
    marginBottom: 10
  },
  interruptionCard: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 8,
    borderWidth: 1,
    padding: 16
  },
  insightRows: {
    gap: 10
  },
  insightRow: {
    alignItems: "center",
    backgroundColor: colors.surfaceSoft,
    borderColor: colors.border,
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: "row",
    justifyContent: "space-between",
    padding: 12
  },
  insightLabel: {
    color: colors.textMuted,
    flex: 1,
    fontSize: 13,
    fontWeight: "700"
  },
  insightValue: {
    color: colors.navy,
    fontSize: 14,
    fontWeight: "800",
    textAlign: "right"
  }
});
