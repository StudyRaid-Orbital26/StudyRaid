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
import { DashboardScreen } from "./src/screens/DashboardScreen";
import { FocusScreen } from "./src/screens/FocusScreen";
import type { Task } from "./src/components/TaskCard";
import { colors } from "./src/theme/colors";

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
  const [taskTitle, setTaskTitle] = useState("");
  const [moduleCode, setModuleCode] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [taskMessage, setTaskMessage] = useState("");
  const [tasksLoading, setTasksLoading] = useState(false);

  const [currentTab, setCurrentTab] = useState<"home" | "focus">("home");

  const loadTasks = useCallback(async () => {
    if (!session?.user.id) {
      setTasks([]);
      return;
    }

    setTasksLoading(true);
    setTaskMessage("");

    const { data, error } = await supabase
      .from("tasks")
      .select("id, title, module_code, due_at, status, created_at")
      .eq("user_id", session.user.id)
      .order("created_at", { ascending: false });

    if (error) {
      setTaskMessage(error.message);
    } else {
      setTasks((data ?? []) as Task[]);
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
            password
          });

    if (result.error) {
      setAuthMessage(result.error.message);

    } else if (authMode === "register" && result.data.session) {
      const { error: profileError } = await supabase.from("profiles").insert({
        id: result.data.session.user.id,
        username: trimmedUsername
      });

      if (profileError) {
        await supabase.auth.signOut();
        setAuthMessage(
          profileError.code === "23505"
            ? "That username is already taken. Please choose another."
            : profileError.message
        );
        
      } else {
        setAuthMessage("");
        setPassword("");
        setUsername("");
      }

    } else {
      setAuthMessage("");
      setPassword("");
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
      setTaskTitle("");
      setModuleCode("");
      setDueDate("");
      setTaskMessage("");
    }
  }

  async function createTask() {
    if (!session?.user.id) {
      setTaskMessage("You must be logged in to create a task.");
      return;
    }

    const trimmedTitle = taskTitle.trim();
    const trimmedModule = moduleCode.trim().toUpperCase();
    const trimmedDueDate = dueDate.trim();

    if (!trimmedTitle) {
      setTaskMessage("Please enter a task title.");
      return;
    }

    if (trimmedDueDate && !/^\d{4}-\d{2}-\d{2}$/.test(trimmedDueDate)) {
      setTaskMessage("Use the due date format YYYY-MM-DD, for example 2026-06-01.");
      return;
    }

    setTasksLoading(true);
    setTaskMessage("");

    const { error } = await supabase.from("tasks").insert({
      user_id: session.user.id,
      title: trimmedTitle,
      module_code: trimmedModule || null,
      due_at: trimmedDueDate || null
    });

    if (error) {
      setTaskMessage(error.message);
    } else {
      setTaskTitle("");
      setModuleCode("");
      setDueDate("");
      setTaskMessage("Task created.");
      await loadTasks();
    }

    setTasksLoading(false);
  }

  async function deleteTask(taskId: string) {
    setTasksLoading(true);
    setTaskMessage("");

    const { error } = await supabase.from("tasks").delete().eq("id", taskId);

    if (error) {
      setTaskMessage(error.message);
    } else {
      setTaskMessage("Task deleted.");
      await loadTasks();
    }

    setTasksLoading(false);
  }

  //Focus Session
  async function saveFocusSession(startTime: Date, elapsedSeconds: number, interrupted: boolean) {
    if (!session?.user.id) {
      return;
    }

    await supabase.from("focus_sessions").insert({
      user_id: session.user.id,
      duration_seconds: elapsedSeconds,
      started_at: startTime.toISOString(),
      ended_at: new Date().toISOString(),
      interrupted
    });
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
                dueDate={dueDate}
                username={username || (session.user.email ?? "Unknown user")}
                moduleCode={moduleCode}
                onCreateTask={createTask}
                onDeleteTask={deleteTask}
                onDueDateChange={setDueDate}
                onLogout={handleLogout}
                onModuleCodeChange={setModuleCode}
                onRefreshTasks={loadTasks}
                onTaskTitleChange={setTaskTitle}
                taskMessage={taskMessage}
                taskTitle={taskTitle}
                tasks={tasks}
                tasksLoading={tasksLoading}
              />
            ) : (
              <FocusScreen
                onStart={() => {}}
                onStop={saveFocusSession}
              />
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
