import { StyleSheet, Text, View } from "react-native";

import { colors } from "../theme/colors";
import type { TaskCompletionStats } from "../utils/analytics";

type TaskCompletionCardProps = {
  stats: TaskCompletionStats;
  hasTasks: boolean;
};

export function TaskCompletionCard({ stats, hasTasks }: TaskCompletionCardProps) {
  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>Task Completion</Text>
      {!hasTasks ? (
        <Text style={styles.emptyText}>Create tasks to track completion progress.</Text>
      ) : (
        <>
          <View style={styles.rateRow}>
            <Text style={styles.rateValue}>{stats.completionRate}%</Text>
            <Text style={styles.rateLabel}>completion rate</Text>
          </View>
          <View style={styles.statsGrid}>
            <Metric label="Completed" value={stats.completed} />
            <Metric label="Pending" value={stats.pending} />
            <Metric label="Overdue" value={stats.overdue} danger={stats.overdue > 0} />
          </View>
        </>
      )}
    </View>
  );
}

function Metric({ label, value, danger = false }: { label: string; value: number; danger?: boolean }) {
  return (
    <View style={[styles.metricBox, danger && styles.metricBoxDanger]}>
      <Text style={[styles.metricValue, danger && styles.metricValueDanger]}>{value}</Text>
      <Text style={styles.metricLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 8,
    borderWidth: 1,
    padding: 16
  },
  cardTitle: {
    color: colors.text,
    fontSize: 18,
    fontWeight: "800",
    marginBottom: 14
  },
  rateRow: {
    alignItems: "baseline",
    flexDirection: "row",
    gap: 8,
    marginBottom: 14
  },
  rateValue: {
    color: colors.tealDark,
    fontSize: 34,
    fontWeight: "800"
  },
  rateLabel: {
    color: colors.textMuted,
    fontSize: 14,
    fontWeight: "700"
  },
  statsGrid: {
    flexDirection: "row",
    gap: 10
  },
  metricBox: {
    backgroundColor: colors.surfaceSoft,
    borderColor: colors.border,
    borderRadius: 8,
    borderWidth: 1,
    flex: 1,
    padding: 12
  },
  metricBoxDanger: {
    backgroundColor: colors.dangerSoft,
    borderColor: colors.danger
  },
  metricValue: {
    color: colors.navy,
    fontSize: 22,
    fontWeight: "800"
  },
  metricValueDanger: {
    color: colors.danger
  },
  metricLabel: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: "700",
    marginTop: 4
  },
  emptyText: {
    color: colors.navyMuted,
    fontSize: 14,
    lineHeight: 20
  }
});
