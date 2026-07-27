import { StyleSheet, Text, View } from "react-native";

import { colors } from "../theme/colors";
import type { RankedTask } from "../utils/taskRanking";
import { PrimaryButton } from "./PrimaryButton";

type RecommendedTaskCardProps = {
  task: RankedTask | null;
  onStartRaid?: (taskId: string) => void;
};

export function RecommendedTaskCard({ task, onStartRaid }: RecommendedTaskCardProps) {
  return (
    <View style={styles.card}>
      <Text style={styles.eyebrow}>Recommended Next Task</Text>

      {task ? (
        <>
          <Text style={styles.title}>{task.title}</Text>
          <Text style={styles.meta}>
            {task.module_code} - {task.timeRemainingLabel}
          </Text>
          {task.recommendationReason ? (
            <View style={styles.reasonPill}>
              <Text style={styles.reasonText}>{task.recommendationReason}</Text>
            </View>
          ) : null}
          {onStartRaid ? (
            <PrimaryButton
              onPress={() => onStartRaid(task.id)}
              style={styles.raidButton}
              title="Start Raid"
              variant="secondary"
            />
          ) : null}
        </>
      ) : (
        <>
          <Text style={styles.title}>All caught up</Text>
          <Text style={styles.meta}>
            No pending academic tasks right now. Add a task when a new deadline lands.
          </Text>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.gold,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 16,
    minHeight: 168,
    padding: 18
  },
  eyebrow: {
    color: colors.gold,
    fontSize: 12,
    fontWeight: "800",
    letterSpacing: 0,
    marginBottom: 8,
    textTransform: "uppercase"
  },
  title: {
    color: "#ffffff",
    fontSize: 21,
    fontWeight: "800",
    lineHeight: 27
  },
  meta: {
    color: colors.textMuted,
    fontSize: 14,
    lineHeight: 20,
    marginTop: 6
  },
  reasonPill: {
    alignSelf: "flex-start",
    backgroundColor: "rgba(255, 255, 255, 0.14)",
    borderRadius: 8,
    marginTop: 12,
    paddingHorizontal: 10,
    paddingVertical: 7
  },
  reasonText: {
    color: "#ffffff",
    fontSize: 13,
    fontWeight: "800"
  },
  raidButton: {
    marginTop: 14
  }
});
