import { StyleSheet, Text, View } from "react-native";

import { colors } from "../theme/colors";
import type { FocusConsistencyStats } from "../utils/analytics";
import { formatMinutes } from "../utils/analytics";

type FocusConsistencyCardProps = {
  consistency: FocusConsistencyStats;
  hasSessions: boolean;
};

export function FocusConsistencyCard({
  consistency,
  hasSessions
}: FocusConsistencyCardProps) {
  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>Focus Consistency</Text>
      {!hasSessions ? (
        <Text style={styles.emptyText}>Complete a focus session to see your study analytics.</Text>
      ) : (
        <>
          <View style={styles.metricGrid}>
            <Metric label="Days this week" value={`${consistency.daysStudiedThisWeek}/7`} />
            <Metric label="Current streak" value={`${consistency.currentStreak}d`} />
            <Metric label="Avg active day" value={formatMinutes(consistency.averageStudyTimePerActiveDay)} />
            <Metric label="Avg session" value={formatMinutes(consistency.averageSessionLength)} />
          </View>
        </>
      )}
    </View>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.metricBox}>
      <Text style={styles.metricValue}>{value}</Text>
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
  metricGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10
  },
  metricBox: {
    backgroundColor: colors.surfaceSoft,
    borderColor: colors.border,
    borderRadius: 8,
    borderWidth: 1,
    flexBasis: "47%",
    flexGrow: 1,
    padding: 12
  },
  metricValue: {
    color: colors.navy,
    fontSize: 20,
    fontWeight: "800"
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
