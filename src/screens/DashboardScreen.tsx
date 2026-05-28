import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from "react-native";

import { AppInput } from "../components/AppInput";
import { AppLogo } from "../components/AppLogo";
import { PrimaryButton } from "../components/PrimaryButton";
import { TaskCard, type Task } from "../components/TaskCard";
import { colors } from "../theme/colors";

type DashboardScreenProps = {
  email: string;
  taskTitle: string;
  moduleCode: string;
  dueDate: string;
  tasks: Task[];
  tasksLoading: boolean;
  taskMessage: string;
  onTaskTitleChange: (value: string) => void;
  onModuleCodeChange: (value: string) => void;
  onDueDateChange: (value: string) => void;
  onCreateTask: () => void;
  onRefreshTasks: () => void;
  onDeleteTask: (taskId: string) => void;
  onLogout: () => void;
};

export function DashboardScreen({
  email,
  taskTitle,
  moduleCode,
  dueDate,
  tasks,
  tasksLoading,
  taskMessage,
  onTaskTitleChange,
  onModuleCodeChange,
  onDueDateChange,
  onCreateTask,
  onRefreshTasks,
  onDeleteTask,
  onLogout
}: DashboardScreenProps) {
  return (
    <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      <View style={styles.header}>
        <AppLogo compact />
        <PrimaryButton onPress={onLogout} title="Log out" variant="secondary" />
      </View>

      <View style={styles.welcomeCard}>
        <Text style={styles.eyebrow}>Signed in</Text>
        <Text style={styles.email}>{email}</Text>
        <Text style={styles.welcomeText}>
          Keep your academic tasks in one place and check that they persist after login.
        </Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Create academic task</Text>
        <Text style={styles.cardDescription}>
          Add a task with a module and due date. It will be saved to Supabase under your account.
        </Text>

        <AppInput
          label="Task title"
          onChangeText={onTaskTitleChange}
          placeholder="Finish CS2030 lab"
          value={taskTitle}
        />

        <AppInput
          autoCapitalize="characters"
          label="Module code"
          onChangeText={onModuleCodeChange}
          placeholder="CS2030"
          value={moduleCode}
        />

        <AppInput
          autoCapitalize="none"
          label="Due date"
          onChangeText={onDueDateChange}
          placeholder="2026-06-01"
          value={dueDate}
        />

        {taskMessage ? <Text style={styles.message}>{taskMessage}</Text> : null}

        <PrimaryButton
          loading={tasksLoading}
          onPress={onCreateTask}
          title="Create task"
        />
      </View>

      <View style={styles.sectionHeader}>
        <View>
          <Text style={styles.cardTitle}>My tasks</Text>
          <Text style={styles.taskCount}>{tasks.length} saved task{tasks.length === 1 ? "" : "s"}</Text>
        </View>
        <PrimaryButton onPress={onRefreshTasks} title="Refresh" variant="secondary" />
      </View>

      {tasksLoading ? (
        <View style={styles.loadingBox}>
          <ActivityIndicator color={colors.teal} />
          <Text style={styles.loadingText}>Loading tasks...</Text>
        </View>
      ) : null}

      {!tasksLoading && tasks.length === 0 ? (
        <View style={styles.emptyState}>
          <Text style={styles.emptyTitle}>No tasks yet</Text>
          <Text style={styles.emptyText}>
            Create your first task above. Then log out and back in to prove database persistence.
          </Text>
        </View>
      ) : null}

      <View style={styles.taskList}>
        {tasks.map((task) => (
          <TaskCard key={task.id} onDelete={onDeleteTask} task={task} />
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 20,
    paddingBottom: 40
  },
  header: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 18
  },
  welcomeCard: {
    backgroundColor: colors.navy,
    borderRadius: 8,
    marginBottom: 16,
    padding: 18
  },
  eyebrow: {
    color: colors.gold,
    fontSize: 12,
    fontWeight: "800",
    letterSpacing: 0,
    marginBottom: 5,
    textTransform: "uppercase"
  },
  email: {
    color: "#ffffff",
    fontSize: 19,
    fontWeight: "800"
  },
  welcomeText: {
    color: "#dbeafe",
    fontSize: 14,
    lineHeight: 20,
    marginTop: 8
  },
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 8,
    borderWidth: 1,
    marginBottom: 20,
    padding: 18
  },
  cardTitle: {
    color: colors.text,
    fontSize: 20,
    fontWeight: "800"
  },
  cardDescription: {
    color: colors.textMuted,
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 16,
    marginTop: 6
  },
  message: {
    backgroundColor: colors.surfaceSoft,
    borderColor: colors.border,
    borderRadius: 8,
    borderWidth: 1,
    color: colors.navy,
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 14,
    padding: 10
  },
  sectionHeader: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 12
  },
  taskCount: {
    color: colors.textMuted,
    fontSize: 13,
    marginTop: 3
  },
  loadingBox: {
    alignItems: "center",
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: "row",
    gap: 10,
    justifyContent: "center",
    marginBottom: 12,
    padding: 16
  },
  loadingText: {
    color: colors.textMuted,
    fontSize: 14,
    fontWeight: "700"
  },
  emptyState: {
    backgroundColor: colors.surfaceSoft,
    borderColor: colors.borderStrong,
    borderRadius: 8,
    borderWidth: 1,
    marginBottom: 12,
    padding: 18
  },
  emptyTitle: {
    color: colors.navy,
    fontSize: 18,
    fontWeight: "800",
    marginBottom: 5
  },
  emptyText: {
    color: colors.navyMuted,
    fontSize: 14,
    lineHeight: 20
  },
  taskList: {
    gap: 12
  }
});
