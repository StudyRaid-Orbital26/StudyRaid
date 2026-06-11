import { StyleSheet, Text, View } from "react-native";

import { colors } from "../theme/colors";
import type { ModuleStudyEffort } from "../utils/analytics";
import { formatMinutes } from "../utils/analytics";

type ModuleBreakdownCardProps = {
  modules: ModuleStudyEffort[];
};

export function ModuleBreakdownCard({ modules }: ModuleBreakdownCardProps) {
  const maxMinutes = Math.max(...modules.map((module) => module.minutes), 1);

  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>Module Breakdown</Text>
      {modules.length === 0 ? (
        <Text style={styles.emptyText}>Study sessions linked to modules will appear here.</Text>
      ) : (
        <View style={styles.rows}>
          {modules.map((module) => (
            <View key={module.moduleCode} style={styles.row}>
              <View style={styles.rowHeader}>
                <Text style={styles.moduleCode}>{module.moduleCode}</Text>
                <Text style={styles.minutes}>{formatMinutes(module.minutes)}</Text>
              </View>
              <View style={styles.progressTrack}>
                <View style={[styles.progressFill, { width: `${Math.max(8, (module.minutes / maxMinutes) * 100)}%` }]} />
              </View>
            </View>
          ))}
        </View>
      )}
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
  rows: {
    gap: 14
  },
  row: {
    gap: 8
  },
  rowHeader: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between"
  },
  moduleCode: {
    color: colors.navy,
    fontSize: 14,
    fontWeight: "800"
  },
  minutes: {
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: "700"
  },
  progressTrack: {
    backgroundColor: colors.surfaceSoft,
    borderRadius: 8,
    height: 10,
    overflow: "hidden"
  },
  progressFill: {
    backgroundColor: colors.gold,
    borderRadius: 8,
    height: "100%"
  },
  emptyText: {
    color: colors.navyMuted,
    fontSize: 14,
    lineHeight: 20
  }
});
