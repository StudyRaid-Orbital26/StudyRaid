import { StyleSheet, Text, View } from "react-native";

import { colors } from "../theme/colors";
import { PrimaryButton } from "./PrimaryButton";

export type Task = {
  id: string;
  title: string;
  module_code: string | null;
  due_at: string | null;
  status: string;
  created_at: string;
};

type TaskCardProps = {
  task: Task;
  onDelete: (taskId: string) => void;
};

export function TaskCard({ task, onDelete }: TaskCardProps) {
  return (
    <View style={styles.card}>
      <View style={styles.topRow}>
        <View style={styles.titleBlock}>
          <Text style={styles.title}>{task.title}</Text>
          <Text style={styles.meta}>
            {task.module_code || "No module"} {task.due_at ? `- Due ${task.due_at}` : "- No due date"}
          </Text>
        </View>
        <View style={styles.statusPill}>
          <Text style={styles.statusText}>{task.status}</Text>
        </View>
      </View>

      <PrimaryButton
        onPress={() => onDelete(task.id)}
        title="Delete task"
        variant="danger"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 8,
    borderWidth: 1,
    gap: 12,
    padding: 14
  },
  topRow: {
    alignItems: "flex-start",
    flexDirection: "row",
    gap: 10,
    justifyContent: "space-between"
  },
  titleBlock: {
    flex: 1
  },
  title: {
    color: colors.text,
    fontSize: 16,
    fontWeight: "800",
    lineHeight: 21
  },
  meta: {
    color: colors.textMuted,
    fontSize: 14,
    marginTop: 5
  },
  statusPill: {
    backgroundColor: colors.successSoft,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5
  },
  statusText: {
    color: colors.success,
    fontSize: 12,
    fontWeight: "800",
    textTransform: "capitalize"
  }
});
