import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View
} from "react-native";
import type { Session } from "@supabase/supabase-js";

import { supabase } from "./lib/supabase";

type AuthMode = "login" | "register";

type Task = {
  id: string;
  title: string;
  module_code: string | null;
  due_at: string | null;
  status: string;
  created_at: string;
};

export default function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [initialising, setInitialising] = useState(true);
  const [authMode, setAuthMode] = useState<AuthMode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authMessage, setAuthMessage] = useState("");
  const [authLoading, setAuthLoading] = useState(false);

  const [tasks, setTasks] = useState<Task[]>([]);
  const [taskTitle, setTaskTitle] = useState("");
  const [moduleCode, setModuleCode] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [taskMessage, setTaskMessage] = useState("");
  const [tasksLoading, setTasksLoading] = useState(false);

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

  useEffect(() => {
    if (session) {
      void loadTasks();
    } else {
      setTasks([]);
    }
  }, [loadTasks, session]);

  async function handleAuth() {
    const trimmedEmail = email.trim();

    if (!trimmedEmail || !password) {
      setAuthMessage("Please enter both email and password.");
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
    } else if (authMode === "register" && !result.data.session) {
      setAuthMessage("Registration successful. Check your email if confirmation is enabled, then log in.");
      setAuthMode("login");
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

  if (initialising) {
    return (
      <SafeAreaView style={styles.centered}>
        <ActivityIndicator size="large" />
        <Text style={styles.mutedText}>Checking saved session...</Text>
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
          <Dashboard
            email={session.user.email ?? "Unknown user"}
            taskTitle={taskTitle}
            moduleCode={moduleCode}
            dueDate={dueDate}
            tasks={tasks}
            tasksLoading={tasksLoading}
            taskMessage={taskMessage}
            onTaskTitleChange={setTaskTitle}
            onModuleCodeChange={setModuleCode}
            onDueDateChange={setDueDate}
            onCreateTask={createTask}
            onRefreshTasks={loadTasks}
            onDeleteTask={deleteTask}
            onLogout={handleLogout}
          />
        ) : (
          <AuthScreen
            mode={authMode}
            email={email}
            password={password}
            loading={authLoading}
            message={authMessage}
            onEmailChange={setEmail}
            onPasswordChange={setPassword}
            onSubmit={handleAuth}
            onModeChange={setAuthMode}
          />
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

type AuthScreenProps = {
  mode: AuthMode;
  email: string;
  password: string;
  loading: boolean;
  message: string;
  onEmailChange: (value: string) => void;
  onPasswordChange: (value: string) => void;
  onSubmit: () => void;
  onModeChange: (mode: AuthMode) => void;
};

function AuthScreen({
  mode,
  email,
  password,
  loading,
  message,
  onEmailChange,
  onPasswordChange,
  onSubmit,
  onModeChange
}: AuthScreenProps) {
  const isLogin = mode === "login";

  return (
    <ScrollView contentContainerStyle={styles.authContainer} keyboardShouldPersistTaps="handled">
      <Text style={styles.appName}>StudyRaid</Text>
      <Text style={styles.subtitle}>Milestone 1 proof of concept</Text>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>{isLogin ? "Log in" : "Register"}</Text>
        <Text style={styles.helperText}>
          Use Supabase Auth to prove that StudyRaid can connect a mobile frontend to a backend.
        </Text>

        <Text style={styles.label}>Email</Text>
        <TextInput
          autoCapitalize="none"
          autoComplete="email"
          keyboardType="email-address"
          onChangeText={onEmailChange}
          placeholder="student@example.com"
          style={styles.input}
          value={email}
        />

        <Text style={styles.label}>Password</Text>
        <TextInput
          autoCapitalize="none"
          onChangeText={onPasswordChange}
          placeholder="At least 6 characters"
          secureTextEntry
          style={styles.input}
          value={password}
        />

        {message ? <Text style={styles.message}>{message}</Text> : null}

        <Pressable
          disabled={loading}
          onPress={onSubmit}
          style={({ pressed }) => [
            styles.primaryButton,
            (pressed || loading) && styles.buttonPressed
          ]}
        >
          <Text style={styles.primaryButtonText}>{loading ? "Please wait..." : isLogin ? "Log in" : "Register"}</Text>
        </Pressable>

        <Pressable
          onPress={() => onModeChange(isLogin ? "register" : "login")}
          style={styles.linkButton}
        >
          <Text style={styles.linkText}>
            {isLogin ? "Need an account? Register" : "Already registered? Log in"}
          </Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

type DashboardProps = {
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

function Dashboard({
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
}: DashboardProps) {
  return (
    <ScrollView contentContainerStyle={styles.dashboardContainer} keyboardShouldPersistTaps="handled">
      <View style={styles.header}>
        <View>
          <Text style={styles.appNameSmall}>StudyRaid</Text>
          <Text style={styles.mutedText}>Logged in as {email}</Text>
        </View>
        <Pressable onPress={onLogout} style={styles.secondaryButton}>
          <Text style={styles.secondaryButtonText}>Log out</Text>
        </Pressable>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Create academic task</Text>
        <Text style={styles.helperText}>
          This proves authenticated task persistence in Supabase PostgreSQL.
        </Text>

        <Text style={styles.label}>Task title</Text>
        <TextInput
          onChangeText={onTaskTitleChange}
          placeholder="Finish CS2030 lab"
          style={styles.input}
          value={taskTitle}
        />

        <Text style={styles.label}>Module code</Text>
        <TextInput
          autoCapitalize="characters"
          onChangeText={onModuleCodeChange}
          placeholder="CS2030"
          style={styles.input}
          value={moduleCode}
        />

        <Text style={styles.label}>Due date</Text>
        <TextInput
          autoCapitalize="none"
          onChangeText={onDueDateChange}
          placeholder="2026-06-01"
          style={styles.input}
          value={dueDate}
        />

        {taskMessage ? <Text style={styles.message}>{taskMessage}</Text> : null}

        <Pressable
          disabled={tasksLoading}
          onPress={onCreateTask}
          style={({ pressed }) => [
            styles.primaryButton,
            (pressed || tasksLoading) && styles.buttonPressed
          ]}
        >
          <Text style={styles.primaryButtonText}>{tasksLoading ? "Saving..." : "Create task"}</Text>
        </Pressable>
      </View>

      <View style={styles.card}>
        <View style={styles.taskHeader}>
          <Text style={styles.cardTitle}>My tasks</Text>
          <Pressable onPress={onRefreshTasks} style={styles.secondaryButton}>
            <Text style={styles.secondaryButtonText}>Refresh</Text>
          </Pressable>
        </View>

        {tasksLoading ? <ActivityIndicator style={styles.loader} /> : null}

        {!tasksLoading && tasks.length === 0 ? (
          <Text style={styles.emptyText}>No tasks yet. Create one above to test database persistence.</Text>
        ) : null}

        {tasks.map((task) => (
          <View key={task.id} style={styles.taskItem}>
            <View style={styles.taskTextBlock}>
              <Text style={styles.taskTitle}>{task.title}</Text>
              <Text style={styles.taskMeta}>
                {task.module_code || "No module"} {task.due_at ? `- Due ${task.due_at}` : "- No due date"}
              </Text>
              <Text style={styles.taskStatus}>Status: {task.status}</Text>
            </View>
            <Pressable onPress={() => onDeleteTask(task.id)} style={styles.deleteButton}>
              <Text style={styles.deleteButtonText}>Delete</Text>
            </Pressable>
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#eef2f7"
  },
  keyboardView: {
    flex: 1
  },
  centered: {
    alignItems: "center",
    backgroundColor: "#eef2f7",
    flex: 1,
    justifyContent: "center",
    gap: 12
  },
  authContainer: {
    flexGrow: 1,
    justifyContent: "center",
    padding: 20
  },
  dashboardContainer: {
    padding: 20,
    paddingBottom: 40
  },
  appName: {
    color: "#0f172a",
    fontSize: 36,
    fontWeight: "800",
    textAlign: "center"
  },
  appNameSmall: {
    color: "#0f172a",
    fontSize: 24,
    fontWeight: "800"
  },
  subtitle: {
    color: "#475569",
    fontSize: 16,
    marginBottom: 24,
    marginTop: 6,
    textAlign: "center"
  },
  header: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 16,
    gap: 12
  },
  card: {
    backgroundColor: "#ffffff",
    borderColor: "#dbe3ee",
    borderRadius: 8,
    borderWidth: 1,
    marginBottom: 16,
    padding: 16
  },
  cardTitle: {
    color: "#0f172a",
    fontSize: 20,
    fontWeight: "700",
    marginBottom: 6
  },
  helperText: {
    color: "#64748b",
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 16
  },
  label: {
    color: "#334155",
    fontSize: 14,
    fontWeight: "700",
    marginBottom: 6
  },
  input: {
    backgroundColor: "#f8fafc",
    borderColor: "#cbd5e1",
    borderRadius: 6,
    borderWidth: 1,
    color: "#0f172a",
    fontSize: 16,
    marginBottom: 12,
    paddingHorizontal: 12,
    paddingVertical: 10
  },
  message: {
    color: "#be123c",
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 12
  },
  mutedText: {
    color: "#64748b",
    fontSize: 14
  },
  primaryButton: {
    alignItems: "center",
    backgroundColor: "#2563eb",
    borderRadius: 6,
    paddingVertical: 12
  },
  primaryButtonText: {
    color: "#ffffff",
    fontSize: 16,
    fontWeight: "700"
  },
  secondaryButton: {
    alignItems: "center",
    backgroundColor: "#e2e8f0",
    borderRadius: 6,
    paddingHorizontal: 12,
    paddingVertical: 9
  },
  secondaryButtonText: {
    color: "#0f172a",
    fontSize: 14,
    fontWeight: "700"
  },
  linkButton: {
    alignItems: "center",
    marginTop: 14
  },
  linkText: {
    color: "#2563eb",
    fontSize: 15,
    fontWeight: "700"
  },
  buttonPressed: {
    opacity: 0.75
  },
  taskHeader: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 12,
    gap: 12
  },
  loader: {
    marginVertical: 16
  },
  emptyText: {
    color: "#64748b",
    fontSize: 15,
    lineHeight: 22
  },
  taskItem: {
    alignItems: "center",
    borderTopColor: "#e2e8f0",
    borderTopWidth: 1,
    flexDirection: "row",
    gap: 12,
    justifyContent: "space-between",
    paddingVertical: 12
  },
  taskTextBlock: {
    flex: 1
  },
  taskTitle: {
    color: "#0f172a",
    fontSize: 16,
    fontWeight: "700"
  },
  taskMeta: {
    color: "#475569",
    fontSize: 14,
    marginTop: 3
  },
  taskStatus: {
    color: "#64748b",
    fontSize: 13,
    marginTop: 3
  },
  deleteButton: {
    backgroundColor: "#fee2e2",
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 8
  },
  deleteButtonText: {
    color: "#b91c1c",
    fontSize: 13,
    fontWeight: "700"
  }
});
