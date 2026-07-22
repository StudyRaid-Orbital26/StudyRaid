import { StyleSheet, Text, View } from "react-native";

import { colors } from "../theme/colors";
import type {
  StudyOracleInsight,
  StudyOracleInsightCategory,
  StudyOracleReport
} from "../types/studyOracle";

type StudyOracleCardProps = {
  report: StudyOracleReport | null;
  loading: boolean;
  errorMessage: string;
};

const categoryLabels: Record<StudyOracleInsightCategory, string> = {
  focus_time: "FOCUS RHYTHM",
  module_balance: "MODULE BALANCE",
  workload_pattern: "WORKLOAD PATTERN",
  consistency: "STUDY CONSISTENCY",
  interruptions: "FOCUS QUALITY",
  planning_accuracy: "PLANNING ACCURACY"
};

export function StudyOracleCard({ report, loading, errorMessage }: StudyOracleCardProps) {
  return (
    <View style={styles.card}>
      <Text style={styles.eyebrow}>STUDY ORACLE</Text>
      <Text style={styles.heading}>Patterns from your study history</Text>

      {loading && !report ? (
        <Text style={styles.stateText}>Reviewing your recent task and focus history...</Text>
      ) : null}

      {!loading && !report && errorMessage ? (
        <Text style={styles.stateText}>{errorMessage}</Text>
      ) : null}

      {report?.status === "collecting" ? (
        <Text style={styles.stateText}>
          {report.collectingMessage ?? "More study history is needed before a reliable pattern can be identified."}
        </Text>
      ) : null}

      {report?.status === "ready" ? (
        <>
          <View style={styles.insightList}>
            {report.insights.map((insight) => (
              <InsightBlock insight={insight} key={insight.id} />
            ))}
          </View>
          <Text style={styles.footer}>
            Generated automatically from {report.history.sessionCount} recent focus {pluralize(report.history.sessionCount, "session")} and {report.history.taskCount} {pluralize(report.history.taskCount, "task")}.
          </Text>
        </>
      ) : null}
    </View>
  );
}

function InsightBlock({ insight }: { insight: StudyOracleInsight }) {
  return (
    <View style={[styles.insight, insight.tone === "warning" && styles.warningInsight]}>
      <Text style={styles.category}>{categoryLabels[insight.category]}</Text>
      <Text style={styles.insightTitle}>{insight.title}</Text>
      <Text style={styles.message}>{insight.message}</Text>
      <View style={styles.evidenceList}>
        {insight.evidence.map((evidence) => (
          <Text key={evidence} style={styles.evidence}>{evidence}</Text>
        ))}
      </View>
    </View>
  );
}

function pluralize(count: number, singular: string) {
  return count === 1 ? singular : `${singular}s`;
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.gold,
    borderRadius: 8,
    borderWidth: 1,
    padding: 16
  },
  eyebrow: {
    color: colors.tealDark,
    fontSize: 11,
    fontWeight: "900",
    letterSpacing: 1.1,
    marginBottom: 5
  },
  heading: {
    color: colors.navy,
    fontSize: 19,
    fontWeight: "800",
    marginBottom: 14
  },
  stateText: {
    color: colors.navyMuted,
    fontSize: 14,
    lineHeight: 21
  },
  insightList: {
    gap: 12
  },
  insight: {
    backgroundColor: colors.surfaceSoft,
    borderLeftColor: colors.teal,
    borderLeftWidth: 4,
    borderRadius: 6,
    padding: 13
  },
  warningInsight: {
    backgroundColor: colors.goldSoft,
    borderLeftColor: colors.gold
  },
  category: {
    color: colors.tealDark,
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 0.9,
    marginBottom: 5
  },
  insightTitle: {
    color: colors.navy,
    fontSize: 16,
    fontWeight: "800",
    lineHeight: 21,
    marginBottom: 5
  },
  message: {
    color: colors.navyMuted,
    fontSize: 14,
    lineHeight: 20
  },
  evidenceList: {
    borderTopColor: colors.border,
    borderTopWidth: 1,
    gap: 4,
    marginTop: 10,
    paddingTop: 9
  },
  evidence: {
    color: colors.text,
    fontSize: 12,
    fontWeight: "700",
    lineHeight: 17
  },
  footer: {
    color: colors.textMuted,
    fontSize: 11,
    lineHeight: 16,
    marginTop: 13
  }
});
