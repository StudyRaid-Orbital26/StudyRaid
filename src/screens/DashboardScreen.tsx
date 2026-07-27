import { useMemo, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from "react-native";

import { AppInput } from "../components/AppInput";
import { AppLogo } from "../components/AppLogo";
import { SectionBanner } from "../components/SectionBanner";
import { PrimaryButton } from "../components/PrimaryButton";
import { RecommendedTaskCard } from "../components/RecommendedTaskCard";
import { StudyOraclePreview } from "../components/StudyOraclePreview";
import { SectionDivider } from "../components/SectionDivider";
import { TaskCard } from "../components/TaskCard";
import { TaskForm } from "../components/TaskForm";
import { XpBar } from "../components/XpBar";
import { colors } from "../theme/colors";
import type { UserProgress } from "../types/raid";
import type { StudyOracleReport } from "../types/studyOracle";
import type { Task, TaskFormValues, TaskStatus } from "../types/task";
import { getRecommendedTask, rankTasks } from "../utils/taskRanking";

type StatusFilter = "all" | TaskStatus;

type DashboardScreenProps = {
  username: string;
  userProgress: UserProgress | null;
  taskForm: TaskFormValues;
  tasks: Task[];
  tasksLoading: boolean;
  taskMessage: string;
  studyOracleReport: StudyOracleReport | null;
  studyOracleLoading: boolean;
  studyOracleError: string;
  onTaskFormChange: (values: TaskFormValues) => void;
  onCreateTask: () => Promise<boolean>;
  onRefreshTasks: () => void;
  onCompleteTask: (taskId: string) => void;
  onDeleteTask: (taskId: string) => void;
  onRescheduleTask: (taskId: string, deadlineDate: string, deadlineTime: string) => void;
  onStartRaid: (taskId: string) => void;
  onOpenAnalytics: () => void;
  onLogout: () => void;
};

const statusFilters: StatusFilter[] = ["all", "pending", "overdue", "completed"];

export function DashboardScreen({
  username,
  userProgress,
  taskForm,
  tasks,
  tasksLoading,
  taskMessage,
  studyOracleReport,
  studyOracleLoading,
  studyOracleError,
  onTaskFormChange,
  onCreateTask,
  onRefreshTasks,
  onCompleteTask,
  onDeleteTask,
  onRescheduleTask,
  onStartRaid,
  onOpenAnalytics,
  onLogout
}: DashboardScreenProps) {
  const { width } = useWindowDimensions();
  const isDesktop = width >= 900;
  const [moduleFilter, setModuleFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [showCreateTask, setShowCreateTask] = useState(false);

  const rankedTasks = useMemo(() => rankTasks(tasks), [tasks]);
  const recommendedTask = useMemo(() => getRecommendedTask(tasks), [tasks]);

  const filteredTasks = useMemo(() => {
    const normalizedModule = moduleFilter.trim().toUpperCase();

    return rankedTasks.filter((task) => {
      const matchesModule = normalizedModule
        ? task.module_code.toUpperCase().includes(normalizedModule)
        : true;
      const matchesStatus = statusFilter === "all" ? true : task.status === statusFilter;

      return matchesModule && matchesStatus;
    });
  }, [moduleFilter, rankedTasks, statusFilter]);

  if (showCreateTask) {
    return (
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <Pressable onPress={() => setShowCreateTask(false)} style={styles.backButton}>
            <Text style={styles.backButtonText}>← Back</Text>
          </Pressable>
        </View>
        <TaskForm
          loading={tasksLoading}
          message={taskMessage}
          onChange={onTaskFormChange}
          onSubmit={async () => {
            const success = await onCreateTask();
            if (success) setShowCreateTask(false);
          }}
          values={taskForm}
        />
      </ScrollView>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      <View style={styles.header}>
        <AppLogo compact />
        <PrimaryButton onPress={onLogout} title="Log out" variant="secondary" />
      </View>

      <View style={[styles.overviewRow, isDesktop && styles.overviewRowDesktop]}>
        <View style={[styles.overviewColumn, isDesktop && styles.overviewColumnDesktop]}>
          <View style={styles.welcomeCard}>
            <Text style={styles.welcomeLabel}>Welcome back,</Text>
            <Text style={styles.email}>{username}</Text>
            {userProgress ? (
              <XpBar level={userProgress.level} showNumbers totalXp={userProgress.total_xp} />
            ) : null}
          </View>
        </View>
        <View style={[styles.overviewColumn, isDesktop && styles.overviewColumnDesktop]}>
          <RecommendedTaskCard onStartRaid={onStartRaid} task={recommendedTask} />
        </View>
      </View>

      <StudyOraclePreview
        errorMessage={studyOracleError}
        loading={studyOracleLoading}
        onOpenAnalytics={onOpenAnalytics}
        report={studyOracleReport}
      />

      <SectionDivider />

      <SectionBanner
        title="Tasks"
        subtitle={`${filteredTasks.length} shown · ${tasks.length} saved`}
      />
      <View style={styles.sectionHeader}>
        <Pressable onPress={() => setShowCreateTask(true)} style={styles.addButton}>
          <Text style={styles.addButtonText}>+</Text>
        </Pressable>
        <PrimaryButton onPress={onRefreshTasks} title="Refresh" variant="secondary" />
      </View>

      <View style={styles.filterPanel}>
        <AppInput
          autoCapitalize="characters"
          label="Filter by Module"
          onChangeText={setModuleFilter}
          placeholder="CS2030"
          value={moduleFilter}
        />

        <Text style={styles.filterLabel}>Status</Text>
        <View style={styles.statusRow}>
          {statusFilters.map((status) => {
            const selected = statusFilter === status;

            return (
              <Pressable
                key={status}
                onPress={() => setStatusFilter(status)}
                style={[styles.statusOption, selected && styles.statusOptionSelected]}
              >
                <Text style={[styles.statusOptionText, selected && styles.statusOptionTextSelected]}>
                  {status}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {tasksLoading ? (
        <View style={styles.loadingBox}>
          <ActivityIndicator color={colors.teal} />
          <Text style={styles.loadingText}>Loading tasks...</Text>
        </View>
      ) : null}

      {!tasksLoading && tasks.length === 0 ? (
        <View style={styles.emptyState}>
          <Text style={styles.emptyTitle}>No Tasks Yet</Text>
          <Text style={styles.emptyText}>
            Add your next assignment, reading, or project deadline to start planning.
          </Text>
        </View>
      ) : null}

      {!tasksLoading && tasks.length > 0 && filteredTasks.length === 0 ? (
        <View style={styles.emptyState}>
          <Text style={styles.emptyTitle}>No Matching Tasks</Text>
          <Text style={styles.emptyText}>
            Try clearing the module filter or switching the status filter.
          </Text>
        </View>
      ) : null}

      <View style={styles.taskList}>
        {filteredTasks.map((task, index) => (
          <TaskCard
            key={task.id}
            onComplete={onCompleteTask}
            onDelete={onDeleteTask}
            onReschedule={onRescheduleTask}
            rank={index + 1}
            task={task}
          />
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    alignSelf: "center",
    padding: 20,
    paddingBottom: 40,
    width: "100%"
  },
  header: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 18
  },
  welcomeCard: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 16,
    minHeight: 168,
    padding: 18
  },
  overviewRow: {
    width: "100%"
  },
  overviewRowDesktop: {
    flexDirection: "row",
    gap: 16
  },
  overviewColumn: {
    width: "100%"
  },
  overviewColumnDesktop: {
    flex: 1,
    minWidth: 0,
    width: "auto"
  },
  welcomeLabel: {
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: "700",
    letterSpacing: 0.8,
    marginBottom: 4,
    textTransform: "uppercase"
  },
  email: {
    color: "#ffffff",
    fontSize: 19,
    fontWeight: "800",
    marginBottom: 2
  },
  sectionHeader: {
    alignItems: "center",
    flexDirection: "row",
    gap: 12,
    justifyContent: "space-between",
    marginBottom: 12
  },
  filterPanel: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 12,
    padding: 14
  },
  filterLabel: {
    color: colors.navyMuted,
    fontSize: 13,
    fontWeight: "700",
    marginBottom: 7
  },
  statusRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8
  },
  statusOption: {
    backgroundColor: colors.surfaceSoft,
    borderColor: colors.border,
    borderRadius: 8,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10
  },
  statusOptionSelected: {
    backgroundColor: colors.teal,
    borderColor: colors.teal
  },
  statusOptionText: {
    color: colors.navy,
    fontSize: 13,
    fontWeight: "800",
    textTransform: "capitalize"
  },
  statusOptionTextSelected: {
    color: "#ffffff"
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
  },
  addButton: {
    alignItems: "center",
    backgroundColor: colors.teal,
    borderRadius: 8,
    height: 36,
    justifyContent: "center",
    width: 36
  },
  addButtonText: {
    color: "#ffffff",
    fontSize: 22,
    fontWeight: "700",
    lineHeight: 26
  },
  backButton: {
    paddingVertical: 8
  },
  backButtonText: {
    color: colors.teal,
    fontSize: 15,
    fontWeight: "800"
  },
  sectionTitle: {
    color: colors.text,
    fontSize: 18,
    fontWeight: "800"
  },
  sectionSubtitle: {
    color: colors.textMuted,
    fontSize: 12,
    marginTop: 2
  }
});
