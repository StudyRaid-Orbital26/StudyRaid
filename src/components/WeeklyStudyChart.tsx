import { StyleSheet, Text, View } from "react-native";

import { colors } from "../theme/colors";
import type { WeeklyStudyDay } from "../utils/analytics";
import { formatMinutes } from "../utils/analytics";

type WeeklyStudyChartProps = {
  data: WeeklyStudyDay[];
};

export function WeeklyStudyChart({ data }: WeeklyStudyChartProps) {
  const maxMinutes = Math.max(...data.map((day) => day.minutes), 1);

  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>Weekly Study Trend</Text>
      <View style={styles.chartRow}>
        {data.map((day) => {
          const barHeight = Math.max(8, Math.round((day.minutes / maxMinutes) * 104));

          return (
            <View key={day.dateKey} style={styles.dayColumn}>
              <View style={styles.barTrack}>
                <View style={[styles.bar, { height: barHeight }]} />
              </View>
              <Text style={styles.dayLabel}>{day.label}</Text>
              <Text style={styles.dayValue}>{day.minutes > 0 ? formatMinutes(day.minutes) : "0"}</Text>
            </View>
          );
        })}
      </View>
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
    marginBottom: 16
  },
  chartRow: {
    alignItems: "flex-end",
    flexDirection: "row",
    gap: 8,
    justifyContent: "space-between"
  },
  dayColumn: {
    alignItems: "center",
    flex: 1,
    minWidth: 34
  },
  barTrack: {
    backgroundColor: colors.surfaceSoft,
    borderRadius: 8,
    height: 112,
    justifyContent: "flex-end",
    marginBottom: 8,
    overflow: "hidden",
    width: "100%"
  },
  bar: {
    backgroundColor: colors.teal,
    borderRadius: 8,
    width: "100%"
  },
  dayLabel: {
    color: colors.navy,
    fontSize: 12,
    fontWeight: "800"
  },
  dayValue: {
    color: colors.textMuted,
    fontSize: 10,
    marginTop: 3,
    textAlign: "center"
  }
});
