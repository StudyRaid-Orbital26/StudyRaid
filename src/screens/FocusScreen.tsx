import { useEffect, useMemo, useRef, useState } from "react";
import { AppState, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import { AppLogo } from "../components/AppLogo";
import { colors } from "../theme/colors";
import type { Task } from "../types/task";

type FocusScreenProps = {
  tasks: Task[];
  onStart: () => void;
  onStop: (startTime: Date, elapsedSeconds: number, interrupted: boolean, task: Task | null) => void;
};

export function FocusScreen({
  tasks,
  onStart,
  onStop
}: FocusScreenProps) {
  const [isRunning, setIsRunning] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const startTimeRef = useRef<Date | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const availableTasks = useMemo(() => tasks.filter((task) => task.status !== "completed"), [tasks]);
  const selectedTask = availableTasks.find((task) => task.id === selectedTaskId) ?? null;

  function formatTime(seconds: number): string {
    const m = Math.floor(seconds / 60).toString().padStart(2, "0");
    const s = (seconds % 60).toString().padStart(2, "0");
    return `${m}:${s}`;
  }

  function startTimer() {
    startTimeRef.current = new Date();
    onStart();
    setIsRunning(true);
    intervalRef.current = setInterval(() => {
      setElapsedSeconds(prev => prev + 1);
    }, 1000);
  }

  async function stopTimer(interrupted: boolean) {
    if (!startTimeRef.current) return;

    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }

    setIsRunning(false);
    onStop(startTimeRef.current, elapsedSeconds, interrupted, selectedTask);
    startTimeRef.current = null;
    setElapsedSeconds(0);
  }

  useEffect(() => {
    const listener = AppState.addEventListener("change", (nextState) => {
      if (nextState === "background" && isRunning) {
        void stopTimer(true);
      }
    });
    return () => listener.remove();
  }, [isRunning, elapsedSeconds]);

  return (
    <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      <View style={styles.header}>
        <AppLogo compact />
      </View>

      <View style={styles.timerCard}>
        <Text style={styles.eyebrow}>Focus Session</Text>
        <Text style={styles.timerDisplay}>{formatTime(elapsedSeconds)}</Text>
        <Text style={styles.timerStatus}>
          {selectedTask ? `${selectedTask.module_code} - ${selectedTask.title}` : "Free study session"}
        </Text>
      </View>

      <View style={styles.taskPanel}>
        <Text style={styles.cardTitle}>Link to Task</Text>
        <Text style={styles.panelText}>
          Module-linked sessions help the analytics dashboard show where your study effort goes.
        </Text>

        <View style={styles.taskOptions}>
          <Pressable
            disabled={isRunning}
            onPress={() => setSelectedTaskId(null)}
            style={[styles.taskOption, selectedTaskId === null && styles.taskOptionSelected]}
          >
            <Text style={[styles.taskOptionText, selectedTaskId === null && styles.taskOptionTextSelected]}>
              Free session
            </Text>
          </Pressable>

          {availableTasks.map((task) => {
            const selected = selectedTaskId === task.id;

            return (
              <Pressable
                disabled={isRunning}
                key={task.id}
                onPress={() => setSelectedTaskId(task.id)}
                style={[styles.taskOption, selected && styles.taskOptionSelected]}
              >
                <Text style={[styles.taskOptionText, selected && styles.taskOptionTextSelected]}>
                  {task.module_code}
                </Text>
                <Text style={[styles.taskOptionTitle, selected && styles.taskOptionTextSelected]}>
                  {task.title}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {availableTasks.length === 0 ? (
          <Text style={styles.emptyText}>Create a task if you want focus time grouped by module.</Text>
        ) : null}
      </View>

      <Pressable
        onPress={isRunning ? () => stopTimer(false) : startTimer}
        style={[styles.timerButton, isRunning ? styles.timerButtonStop : styles.timerButtonStart]}
      >
        <Text style={styles.timerButtonText}>{isRunning ? "Stop Session" : "Start Session"}</Text>
      </Pressable>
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
  timerCard: {
    alignItems: "center",
    backgroundColor: colors.surfaceSoft,
    borderColor: colors.gold,
    borderRadius: 8,
    borderWidth: 1,
    marginBottom: 20,
    padding: 32
  },
  eyebrow: {
    color: colors.gold,
    fontSize: 12,
    fontWeight: "800",
    letterSpacing: 1,
    marginBottom: 16,
    textTransform: "uppercase"
  },
  timerDisplay: {
    color: "#ffffff",
    fontSize: 72,
    fontWeight: "800",
    letterSpacing: 0,
    marginBottom: 16
  },
  timerStatus: {
    color: "#e8e0d0",
    fontSize: 14,
    textAlign: "center"
  },
  taskPanel: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 8,
    borderWidth: 1,
    marginBottom: 20,
    padding: 16
  },
  cardTitle: {
    color: colors.text,
    fontSize: 18,
    fontWeight: "800",
    marginBottom: 8
  },
  panelText: {
    color: colors.textMuted,
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 12
  },
  taskOptions: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10
  },
  taskOption: {
    backgroundColor: colors.surfaceSoft,
    borderColor: colors.border,
    borderRadius: 8,
    borderWidth: 1,
    flexBasis: "47%",
    flexGrow: 1,
    minHeight: 56,
    padding: 12
  },
  taskOptionSelected: {
    backgroundColor: colors.teal,
    borderColor: colors.teal
  },
  taskOptionText: {
    color: colors.navy,
    fontSize: 13,
    fontWeight: "800"
  },
  taskOptionTitle: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: "700",
    marginTop: 4
  },
  taskOptionTextSelected: {
    color: "#ffffff"
  },
  emptyText: {
    color: colors.navyMuted,
    fontSize: 13,
    lineHeight: 18,
    marginTop: 10
  },
  timerButton: {
    alignItems: "center",
    borderRadius: 8,
    padding: 16
  },
  timerButtonStart: {
    backgroundColor: colors.teal
  },
  timerButtonStop: {
    backgroundColor: colors.danger
  },
  timerButtonText: {
    color: "#ffffff",
    fontSize: 16,
    fontWeight: "800"
  }
});
