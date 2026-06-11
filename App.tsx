import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
  StyleSheet,
  Text,
  View,
  Pressable
} from "react-native";
import type { Session } from "@supabase/supabase-js";

import { supabase } from "./lib/supabase";
import { AuthScreen, type AuthMode } from "./src/screens/AuthScreen";
import { AnalyticsScreen } from "./src/screens/AnalyticsScreen";
import { DashboardScreen } from "./src/screens/DashboardScreen";
import { FocusScreen } from "./src/screens/FocusScreen";
import { colors } from "./src/theme/colors";
import type { Task, TaskFormValues } from "./src/types/task";
import { getEffectiveTaskStatus } from "./src/utils/taskRanking";

const initialTaskForm: TaskFormValues = {
  title: "",
  moduleCode: "",
  deadlineDate: "",
  deadlineTime: "23:59",
  estimatedMinutes: "",
  priority: "medium"
};

export default function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [initialising, setInitialising] = useState(true);
  const [authMode, setAuthMode] = useState<AuthMode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [username, setUsername] = useState("");
  const [authMessage, setAuthMessage] = useState("");
  const [authLoading, setAuthLoading] = useState(false);

  const [tasks, setTasks] = useState<Task[]>([]);
  const [taskForm, setTaskForm] = useState<TaskFormValues>(initialTaskForm);
  const [taskMessage, setTaskMessage] = useState("");
  const [tasksLoading, setTasksLoading] = useState(false);

  const [currentTab, setCurrentTab] = useState<"home" | "focus" | "analytics">("home");

  const loadTasks = useCallback(async () => {
    if (!session?.user.id) {
      setTasks([]);
      return;
    }

    setTasksLoading(true);
    setTaskMessage("");

    const { data, error } = await supabase
      .from("tasks")
      .select("id, user_id, title, module_code, deadline_at, estimated_minutes, priority, status, created_at, completed_at, rescheduled_count")
      .eq("user_id", session.user.id)
      .order("deadline_at", { ascending: true });

    if (error) {
      setTaskMessage(error.message);
    } else {
      const loadedTasks = (data ?? []) as Task[];
      const now = new Date();
      const overdueIds = loadedTasks
        .filter((task) => task.status === "pending" && getEffectiveTaskStatus(task, now) === "overdue")
        .map((task) => task.id);

      if (overdueIds.length > 0) {
        await supabase
          .from("tasks")
          .update({ status: "overdue" })
          .eq("user_id", session.user.id)
          .in("id", overdueIds);
      }

      setTasks(
        loadedTasks.map((task) => ({
          ...task,
          status: getEffectiveTaskStatus(task, now)
        }))
      );
    }

    setTasksLoading(false);
  }, [session?.user.id]);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setInitialising(false);
    });

    const { data } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
    });

    return () => {
      data.subscription.unsubscribe();
    };
  }, []);

  async function loadProfile(userId: string) {
    const { data } = await supabase
      .from("profiles")
      .select("username")
      .eq("id", userId)
      .single();
    if (data) setUsername(data.username);
  }

  useEffect(() => {
    if (session) {
      void loadTasks();
      void loadProfile(session.user.id);
    } else {
      setTasks([]);
    }
  }, [loadTasks, session]);

  async function handleAuth() {
    const trimmedEmail = email.trim();
    const trimmedUsername = username.trim();

    if (!trimmedEmail) {
      setAuthMessage("Please enter an email.");
      return;
    }

    if (!password) {
      setAuthMessage("Please enter a password.");
      return;
    }

    if (authMode === "register" && !trimmedUsername) {
      setAuthMessage("Please enter a username.");
      return;
    }

    setAuthLoading(true);
    setAuthMessage("");

    const result =
      authMode === "login"
        ? await supabase.auth.signInWithPassword({
            email: trimmedEmail,
            password
          })
        : await supabase.auth.signUp({
            email: trimmedEmail,
            password,
            options: {
              data: {
                username: trimmedUsername
              }
            }
          });

    if (result.error) {
      setAuthMessage(result.error.message);

    } else if (authMode === "register" && !result.data.session) {
      setAuthMessage("Account created. Please check your email to confirm your account, then log in.");
      setAuthMode("login");
      setPassword("");
      setUsername("");

    } else {
      setAuthMessage("");
      setPassword("");
      if (authMode === "register") {
        setUsername("");
      }
    }

    setAuthLoading(false);
  }

  async function handleLogout() {
    const { error } = await supabase.auth.signOut();

    if (error) {
      Alert.alert("Logout failed", error.message);
    } else {
      setEmail("");
      setPassword("");
      setUsername("");
      setTaskForm(initialTaskForm);
      setTaskMessage("");
    }
  }

  function parseEstimatedMinutes(value: string) {
    const trimmed = value.trim().toLowerCase();
    const match = trimmed.match(/^(\d+(?:\.\d+)?)\s*(h|hr|hrs|hour|hours|m|min|mins|minute|minutes)?$/);

    if (!match) return Number.NaN;

    const amount = Number(match[1]);
    const unit = match[2];

    if (!Number.isFinite(amount) || amount <= 0) return Number.NaN;
    if (unit && ["h", "hr", "hrs", "hour", "hours"].includes(unit)) {
      return Math.round(amount * 60);
    }

    return Math.round(amount);
  }

  function buildDeadlineIso(dateValue: string, timeValue: string) {
    const trimmedDate = dateValue.trim();
    const trimmedTime = timeValue.trim();

    if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmedDate)) {
      return null;
    }

    if (!/^\d{2}:\d{2}$/.test(trimmedTime)) {
      return null;
    }

    const deadline = new Date(`${trimmedDate}T${trimmedTime}:00`);

    if (Number.isNaN(deadline.getTime())) {
      return null;
    }

    return deadline.toISOString();
  }

  async function createTask() {
    if (!session?.user.id) {
      setTaskMessage("You must be logged in to create a task.");
      return;
    }

    const trimmedTitle = taskForm.title.trim();
    const trimmedModule = taskForm.moduleCode.trim().toUpperCase();
    const estimatedMinutes = parseEstimatedMinutes(taskForm.estimatedMinutes);
    const deadlineAt = buildDeadlineIso(taskForm.deadlineDate, taskForm.deadlineTime);

    if (!trimmedTitle) {
      setTaskMessage("Please enter a task title.");
      return;
    }

    if (!trimmedModule) {
      setTaskMessage("Please enter a module code.");
      return;
    }

    if (!deadlineAt) {
      setTaskMessage("Use deadline date YYYY-MM-DD and time HH:MM, for example 2026-06-15 and 23:59.");
      return;
    }

    if (!Number.isFinite(estimatedMinutes) || estimatedMinutes <= 0) {
      setTaskMessage("Estimated duration must be positive, for example 90 or 2h.");
      return;
    }

    setTasksLoading(true);
    setTaskMessage("");

    const { error } = await supabase.from("tasks").insert({
      user_id: session.user.id,
      title: trimmedTitle,
      module_code: trimmedModule,
      deadline_at: deadlineAt,
      estimated_minutes: estimatedMinutes,
      priority: taskForm.priority,
      status: new Date(deadlineAt).getTime() < Date.now() ? "overdue" : "pending"
    });

    if (error) {
      setTaskMessage(error.message);
    } else {
      setTaskForm(initialTaskForm);
      setTaskMessage("Task created.");
      await loadTasks();
    }

    setTasksLoading(false);
  }

  async function completeTask(taskId: string) {
    setTasksLoading(true);
    setTaskMessage("");

    const { error } = await supabase
      .from("tasks")
      .update({
        completed_at: new Date().toISOString(),
        status: "completed"
      })
      .eq("id", taskId)
      .eq("user_id", session?.user.id);

    if (error) {
      setTaskMessage(error.message);
    } else {
      setTaskMessage("Task marked as completed.");
      await loadTasks();
    }

    setTasksLoading(false);
  }

  async function deleteTask(taskId: string) {
    setTasksLoading(true);
    setTaskMessage("");

    const { error } = await supabase
      .from("tasks")
      .delete()
      .eq("id", taskId)
      .eq("user_id", session?.user.id);

    if (error) {
      setTaskMessage(error.message);
    } else {
      setTaskMessage("Task deleted.");
      await loadTasks();
    }

    setTasksLoading(false);
  }

  async function rescheduleTask(taskId: string, deadlineDate: string, deadlineTime: string) {
    const task = tasks.find((item) => item.id === taskId);

    if (!task) {
      setTaskMessage("Task not found.");
      return;
    }

    const nextDeadline = buildDeadlineIso(deadlineDate, deadlineTime);

    if (!nextDeadline) {
      setTaskMessage("Use reschedule date YYYY-MM-DD and time HH:MM, for example 2026-06-20 and 23:59.");
      return;
    }

    const nextStatus = new Date(nextDeadline).getTime() < Date.now() ? "overdue" : "pending";

    setTasksLoading(true);
    setTaskMessage("");

    const { error } = await supabase
      .from("tasks")
      .update({
        deadline_at: nextDeadline,
        rescheduled_count: task.rescheduled_count + 1,
        status: nextStatus
      })
      .eq("id", taskId)
      .eq("user_id", session?.user.id);

    if (error) {
      setTaskMessage(error.message);
    } else {
      setTaskMessage("Task deadline updated.");
      await loadTasks();
    }

    setTasksLoading(false);
  }

  //Focus Session
  async function saveFocusSession(startTime: Date, elapsedSeconds: number, interrupted: boolean, task: Task | null) {
    if (!session?.user.id) {
      return;
    }

    const actualMinutes = elapsedSeconds > 0 ? Math.max(1, Math.round(elapsedSeconds / 60)) : 0;
    const enrichedSession = {
      user_id: session.user.id,
      task_id: task?.id ?? null,
      module_code: task?.module_code ?? null,
      planned_minutes: task?.estimated_minutes ?? null,
      actual_minutes: actualMinutes,
      completed: !interrupted,
      interruption_count: interrupted ? 1 : 0,
      duration_seconds: elapsedSeconds,
      started_at: startTime.toISOString(),
      ended_at: new Date().toISOString(),
      interrupted
    };

    const { error } = await supabase.from("focus_sessions").insert(enrichedSession);

    if (error) {
      await supabase.from("focus_sessions").insert({
        user_id: session.user.id,
        duration_seconds: elapsedSeconds,
        started_at: startTime.toISOString(),
        ended_at: enrichedSession.ended_at,
        interrupted
      });
    }
  }

  if (initialising) {
    return (
      <SafeAreaView style={styles.centered}>
        <ActivityIndicator color={colors.teal} size="large" />
        <Text style={styles.loadingText}>Loading StudyRaid...</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={styles.keyboardView}
      >
        {session ? (
          <>
            {currentTab === "home" ? (
              <DashboardScreen
                username={username || (session.user.email ?? "Unknown user")}
                onCreateTask={createTask}
                onCompleteTask={completeTask}
                onDeleteTask={deleteTask}
                onLogout={handleLogout}
                onOpenAnalytics={() => setCurrentTab("analytics")}
                onRefreshTasks={loadTasks}
                onRescheduleTask={rescheduleTask}
                onTaskFormChange={setTaskForm}
                taskForm={taskForm}
                taskMessage={taskMessage}
                tasks={tasks}
                tasksLoading={tasksLoading}
              />
            ) : currentTab === "focus" ? (
              <FocusScreen
                tasks={tasks}
                onStart={() => {}}
                onStop={saveFocusSession}
              />
            ) : (
              <AnalyticsScreen userId={session.user.id} />
            )}
            <View style={styles.tabBar}>
              <Pressable
                onPress={() => setCurrentTab("home")}
                style={[styles.tabItem, currentTab === "home" && styles.tabItemActive]}
              >
                <Text style={[styles.tabLabel, currentTab === "home" && styles.tabLabelActive]}>
                  Home
                </Text>
              </Pressable>
              <Pressable
                onPress={() => setCurrentTab("focus")}
                style={[styles.tabItem, currentTab === "focus" && styles.tabItemActive]}
              >
                <Text style={[styles.tabLabel, currentTab === "focus" && styles.tabLabelActive]}>
                  Focus
                </Text>
              </Pressable>
              <Pressable
                onPress={() => setCurrentTab("analytics")}
                style={[styles.tabItem, currentTab === "analytics" && styles.tabItemActive]}
              >
                <Text style={[styles.tabLabel, currentTab === "analytics" && styles.tabLabelActive]}>
                  Analytics
                </Text>
              </Pressable>
            </View>
          </>
        ) : (
          <AuthScreen
            email={email}
            loading={authLoading}
            message={authMessage}
            mode={authMode}
            onEmailChange={setEmail}
            onModeChange={setAuthMode}
            onPasswordChange={setPassword}
            onUsernameChange={setUsername}
            onSubmit={handleAuth}
            password={password}
            username={username}
          />
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    backgroundColor: colors.background,
    flex: 1
  },
  keyboardView: {
    flex: 1
  },
  centered: {
    alignItems: "center",
    backgroundColor: colors.background,
    flex: 1,
    gap: 12,
    justifyContent: "center"
  },
  loadingText: {
    color: colors.navyMuted,
    fontSize: 15,
    fontWeight: "700"
  },
  tabBar: {
    backgroundColor: colors.surface,
    borderTopColor: colors.border,
    borderTopWidth: 1,
    flexDirection: "row"
  },
  tabItem: {
    alignItems: "center",
    flex: 1,
    paddingVertical: 12
  },
  tabItemActive: {
    borderTopColor: colors.teal,
    borderTopWidth: 2
  },
  tabLabel: {
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: "700"
  },
  tabLabelActive: {
    color: colors.teal
  }
});
