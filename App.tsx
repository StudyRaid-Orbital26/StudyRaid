import { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
  StyleSheet,
  Text,
  View,
  Pressable,
  useWindowDimensions
} from "react-native";
import type { Session } from "@supabase/supabase-js";

import { supabase } from "./lib/supabase";
import { LevelUpModal } from "./src/components/LevelUpModal";
import { AuthScreen, type AuthMode } from "./src/screens/AuthScreen";
import { AnalyticsScreen } from "./src/screens/AnalyticsScreen";
import { DashboardScreen } from "./src/screens/DashboardScreen";
import { FocusHubScreen } from "./src/screens/FocusHubScreen";
import { FriendsScreen } from "./src/screens/FriendsScreen";
import { RaidPartiesScreen } from "./src/screens/RaidPartiesScreen";
import { RaidPartyScreen } from "./src/screens/RaidPartyScreen";
import { RaidScreen } from "./src/screens/RaidScreen";
import { contributeToGroupRaid } from "./src/services/cooperativeService";
import {
  loadGroupRaidTarget,
  loadPendingGroupContribution,
  saveGroupRaidTarget,
  savePendingGroupContribution
} from "./src/services/groupRaidTargetStorage";
import { saveRaidCompletion } from "./src/services/raidService";
import { useStudyOracle } from "./src/hooks/useStudyOracle";
import { colors } from "./src/theme/colors";
import type { RaidResult, UserProgress } from "./src/types/raid";
import type { GroupRaidTarget, PendingGroupContribution } from "./src/types/cooperative";
import type { Task, TaskFormValues } from "./src/types/task";
import { getAchievementTitle } from "./src/utils/achievements";
import { getEffectiveTaskStatus } from "./src/utils/taskRanking";

const initialTaskForm: TaskFormValues = {
  title: "",
  moduleCode: "",
  deadlineDate: "",
  deadlineTime: "23:59",
  estimatedMinutes: "",
  priority: "medium"
};

type AppTab = "home" | "focus" | "analytics" | "friends";
type FocusView = "hub" | "parties" | "timer";

export default function App() {
  const { width } = useWindowDimensions();
  const isDesktop = width >= 900;
  const [session, setSession] = useState<Session | null>(null);
  const [initialising, setInitialising] = useState(true);
  const [showLevelUp, setShowLevelUp] = useState(false);
  const [levelUpData, setLevelUpData] = useState<{ level: number; newAchievement: string | null }>({ level: 1, newAchievement: null });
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

  const [currentTab, setCurrentTab] = useState<AppTab>("home");
  const [focusView, setFocusView] = useState<FocusView>("hub");
  const [raidScreenKey, setRaidScreenKey] = useState(0);
  const [initialRaidTaskId, setInitialRaidTaskId] = useState<string | null>(null);
  const [userProgress, setUserProgress] = useState<UserProgress | null>(null);
  const prevLevelRef = useRef<number | null>(null);
  const [selectedPartyId, setSelectedPartyId] = useState<string | null>(null);
  const [groupRaidTarget, setGroupRaidTarget] = useState<GroupRaidTarget | null>(null);
  const [lastCompletedGroupRaidTarget, setLastCompletedGroupRaidTarget] = useState<GroupRaidTarget | null>(null);
  const {
    report: studyOracleReport,
    loading: studyOracleLoading,
    errorMessage: studyOracleError,
    refresh: refreshStudyOracle
  } = useStudyOracle(session?.user.id);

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

  useEffect(() => {
    if (!userProgress) return;
    const newLevel = userProgress.level;
    const prevLevel = prevLevelRef.current;

    if (prevLevel !== null && newLevel > prevLevel) {
      const prevTitle = getAchievementTitle(prevLevel);
      const newTitle = getAchievementTitle(newLevel);
      setLevelUpData({
        level: newLevel,
        newAchievement: newTitle !== prevTitle ? newTitle : null
      });
      setShowLevelUp(true);
    }

    prevLevelRef.current = newLevel;
  }, [userProgress]);

  async function loadProfile(userId: string) {
    const { data } = await supabase
      .from("profiles")
      .select("username")
      .eq("id", userId)
      .single();
    if (data) setUsername(data.username);
  }

  async function loadUserProgress(userId: string) {
    const { data } = await supabase
      .from("user_progress")
      .select("user_id, total_xp, level, current_streak, longest_streak, last_study_date, updated_at")
      .eq("user_id", userId)
      .maybeSingle();
    if (data) setUserProgress(data as UserProgress);
  }

  useEffect(() => {
    if (session) {
      void loadTasks();
      void loadProfile(session.user.id);
      void loadUserProgress(session.user.id);
    } else {
      setTasks([]);
      setUserProgress(null);
    }
  }, [loadTasks, session]);

  useEffect(() => {
    void loadGroupRaidTarget().then((target) => {
      if (target && session?.user.id && target.userId === session.user.id) {
        setGroupRaidTarget(target);
        setFocusView("timer");
        setRaidScreenKey((current) => current + 1);
      }
    });
  }, [session?.user.id]);

  useEffect(() => {
    if (!session?.user.id) return;
    void loadPendingGroupContribution().then(async (pending) => {
      if (!pending || pending.userId !== session.user.id) return;
      const retried = await contributeToGroupRaid(pending.groupRaidId, pending.focusSessionId);
      if (retried.data) {
        if (retried.data.progress) setUserProgress(retried.data.progress);
        setGroupRaidTarget(null);
        await Promise.all([savePendingGroupContribution(null), saveGroupRaidTarget(null)]);
      } else if (retried.retryable === false) {
        setGroupRaidTarget(null);
        await Promise.all([savePendingGroupContribution(null), saveGroupRaidTarget(null)]);
      }
    });
  }, [session?.user.id]);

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
      setSelectedPartyId(null);
      setGroupRaidTarget(null);
      setFocusView("hub");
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

  async function createTask(): Promise<boolean> {
    if (!session?.user.id) {
      setTaskMessage("You must be logged in to create a task.");
      return false;
    }

    const trimmedTitle = taskForm.title.trim();
    const trimmedModule = taskForm.moduleCode.trim().toUpperCase();
    const estimatedMinutes = parseEstimatedMinutes(taskForm.estimatedMinutes);
    const deadlineAt = buildDeadlineIso(taskForm.deadlineDate, taskForm.deadlineTime);

    if (!trimmedTitle) {
      setTaskMessage("Please enter a task title.");
      return false;
    }

    if (!trimmedModule) {
      setTaskMessage("Please enter a module code.");
      return false;
    }

    if (!deadlineAt) {
      setTaskMessage("Use deadline date YYYY-MM-DD and time HH:MM, for example 2026-06-15 and 23:59.");
      return false;
    }

    if (!Number.isFinite(estimatedMinutes) || estimatedMinutes <= 0) {
      setTaskMessage("Estimated duration must be positive, for example 90 or 2h.");
      return false;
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
      setTasksLoading(false);
      return false;
    }

    setTaskForm(initialTaskForm);
    setTaskMessage("Task created.");
    await loadTasks();
    void refreshStudyOracle();
    setTasksLoading(false);
    return true;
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
      void refreshStudyOracle();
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
      void refreshStudyOracle();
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
      void refreshStudyOracle();
    }

    setTasksLoading(false);
  }

  function startRaidForTask(taskId: string) {
    setGroupRaidTarget(null);
    void saveGroupRaidTarget(null);
    setInitialRaidTaskId(taskId);
    setRaidScreenKey((current) => current + 1);
    setFocusView("timer");
    setCurrentTab("focus");
  }

  function startSoloRaid() {
    setGroupRaidTarget(null);
    setLastCompletedGroupRaidTarget(null);
    void saveGroupRaidTarget(null);
    setInitialRaidTaskId(null);
    setRaidScreenKey((current) => current + 1);
    setFocusView("timer");
  }

  function returnToFocusHub() {
    setGroupRaidTarget(null);
    setLastCompletedGroupRaidTarget(null);
    void saveGroupRaidTarget(null);
    setSelectedPartyId(null);
    setFocusView("hub");
  }

  const clearInitialRaidTask = useCallback(() => {
    setInitialRaidTaskId(null);
  }, []);

  async function handleRaidComplete(result: RaidResult) {
    if (!session?.user.id) {
      return {
        progress: null,
        focusSessionId: null,
        errorMessage: "Raid result was not saved because you are not logged in.",
        retryable: false
      };
    }

    const saved = await saveRaidCompletion(session.user.id, result);
    if (saved.progress) setUserProgress(saved.progress);
    if (saved.focusSessionId) void refreshStudyOracle();

    if (!groupRaidTarget || !saved.focusSessionId) return saved;

    const completedTarget = groupRaidTarget;
    setLastCompletedGroupRaidTarget(completedTarget);

    const pending: PendingGroupContribution = {
      ...groupRaidTarget,
      userId: session.user.id,
      focusSessionId: saved.focusSessionId
    };
    await savePendingGroupContribution(pending);
    const contribution = await contributeToGroupRaid(groupRaidTarget.groupRaidId, saved.focusSessionId);

    if (contribution.data) {
      if (contribution.data.progress) setUserProgress(contribution.data.progress);
      setLastCompletedGroupRaidTarget({
        ...completedTarget,
        bossCurrentHp: contribution.data.raid.current_hp,
        bossMaxHp: contribution.data.raid.max_hp,
        bossName: contribution.data.raid.boss_name
      });
      setGroupRaidTarget(null);
      await Promise.all([savePendingGroupContribution(null), saveGroupRaidTarget(null)]);
      return {
        ...saved,
        progress: contribution.data.progress ?? saved.progress,
        errorMessage: contribution.data.already_contributed
          ? "This saved focus session had already contributed to the party raid. No duplicate damage was applied."
          : `Party contribution applied: ${contribution.data.contribution.damage_dealt} damage to ${contribution.data.raid.boss_name}.`
      };
    }

    if (contribution.retryable === false) {
      setGroupRaidTarget(null);
      await Promise.all([savePendingGroupContribution(null), saveGroupRaidTarget(null)]);
    }

    return {
      ...saved,
      errorMessage: [
        saved.errorMessage,
        contribution.errorMessage,
        contribution.retryable === false
          ? "The focus session remains saved, but it cannot damage this party raid."
          : "The focus session is saved and can be retried safely."
      ].filter(Boolean).join(" "),
      retryable: contribution.retryable
    };
  }

  async function startFocusForGroupRaid(target: GroupRaidTarget) {
    if (!session?.user.id) return;
    const savedTarget = { ...target, userId: session.user.id };
    setLastCompletedGroupRaidTarget(null);
    setGroupRaidTarget(savedTarget);
    await saveGroupRaidTarget(savedTarget);
    setInitialRaidTaskId(null);
    setRaidScreenKey((current) => current + 1);
    setFocusView("timer");
    setCurrentTab("focus");
  }

  function returnToCompletedParty() {
    const target = lastCompletedGroupRaidTarget ?? groupRaidTarget;
    if (!target) {
      returnToFocusHub();
      return;
    }

    setGroupRaidTarget(null);
    void saveGroupRaidTarget(null);
    setSelectedPartyId(target.groupId);
    setFocusView("parties");
    setCurrentTab("focus");
  }

  function startAnotherPartyFocus() {
    const target = lastCompletedGroupRaidTarget ?? groupRaidTarget;
    if (!target || !session?.user.id) return;

    const savedTarget = { ...target, userId: session.user.id };
    setGroupRaidTarget(savedTarget);
    setLastCompletedGroupRaidTarget(null);
    void saveGroupRaidTarget(savedTarget);
    setInitialRaidTaskId(null);
    setRaidScreenKey((current) => current + 1);
    setFocusView("timer");
    setCurrentTab("focus");
  }

  function renderTabBar() {
    if (!session) return null;

    return (
      <View style={[styles.tabBar, isDesktop && styles.tabBarDesktop]}>
        <Pressable
          onPress={() => {
            setCurrentTab("home");
            void loadUserProgress(session.user.id);
          }}
          style={[styles.tabItem, isDesktop && styles.tabItemDesktop, currentTab === "home" && styles.tabItemActive]}
        >
          <Text style={[styles.tabLabel, currentTab === "home" && styles.tabLabelActive]}>Home</Text>
        </Pressable>
        <Pressable
          onPress={() => setCurrentTab("focus")}
          style={[styles.tabItem, isDesktop && styles.tabItemDesktop, currentTab === "focus" && styles.tabItemActive]}
        >
          <Text style={[styles.tabLabel, currentTab === "focus" && styles.tabLabelActive]}>Focus</Text>
        </Pressable>
        <Pressable
          onPress={() => setCurrentTab("analytics")}
          style={[styles.tabItem, isDesktop && styles.tabItemDesktop, currentTab === "analytics" && styles.tabItemActive]}
        >
          <Text style={[styles.tabLabel, currentTab === "analytics" && styles.tabLabelActive]}>Analytics</Text>
        </Pressable>
        <Pressable
          onPress={() => setCurrentTab("friends")}
          style={[styles.tabItem, isDesktop && styles.tabItemDesktop, currentTab === "friends" && styles.tabItemActive]}
        >
          <Text style={[styles.tabLabel, currentTab === "friends" && styles.tabLabelActive]}>Friends</Text>
        </Pressable>
      </View>
    );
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
    <View style={styles.background}>
      {isDesktop ? (
        <>
          <Image source={require("./assets/background.png")} resizeMode="cover" style={[styles.desktopRail, styles.desktopRailLeft]} />
          <Image source={require("./assets/background.png")} resizeMode="cover" style={[styles.desktopRail, styles.desktopRailRight]} />
          <View style={styles.desktopBackdropTint} />
        </>
      ) : (
        <>
          <Image source={require("./assets/background.png")} resizeMode="cover" style={styles.mobileBackdrop} />
          <View style={styles.overlay} />
        </>
      )}
      <SafeAreaView style={styles.safeArea}>
        <View style={[styles.appFrame, isDesktop && styles.appFrameDesktop]}>
          <KeyboardAvoidingView
            behavior={Platform.OS === "ios" ? "padding" : undefined}
            style={styles.keyboardView}
          >
        {session ? (
          <>
            {isDesktop ? renderTabBar() : null}
            <View style={styles.contentArea}>
              {currentTab === "home" ? (
                <DashboardScreen
                username={username || (session.user.email ?? "Unknown user")}
                userProgress={userProgress}
                studyOracleReport={studyOracleReport}
                studyOracleLoading={studyOracleLoading}
                studyOracleError={studyOracleError}
                onCreateTask={createTask}
                onCompleteTask={completeTask}
                onDeleteTask={deleteTask}
                onLogout={handleLogout}
                onOpenAnalytics={() => setCurrentTab("analytics")}
                onRefreshTasks={loadTasks}
                onRescheduleTask={rescheduleTask}
                onStartRaid={startRaidForTask}
                onTaskFormChange={setTaskForm}
                taskForm={taskForm}
                taskMessage={taskMessage}
                tasks={tasks}
                tasksLoading={tasksLoading}
                />
              ) : currentTab === "analytics" ? (
                <AnalyticsScreen
                studyOracleError={studyOracleError}
                studyOracleLoading={studyOracleLoading}
                studyOracleReport={studyOracleReport}
                userId={session.user.id}
                username={username || (session.user.email ?? "Unknown user")}
                />
              ) : currentTab === "friends" ? (
                <FriendsScreen userId={session.user.id} />
              ) : currentTab === "focus" && focusView === "hub" ? (
                <FocusHubScreen
                onChooseParty={() => {
                  setSelectedPartyId(null);
                  setFocusView("parties");
                }}
                onChooseSolo={startSoloRaid}
                />
              ) : currentTab === "focus" && focusView === "parties" ? (
                selectedPartyId ? (
                  <RaidPartyScreen
                  groupId={selectedPartyId}
                  onBack={() => setSelectedPartyId(null)}
                  onStartFocus={(target) => void startFocusForGroupRaid(target)}
                  userId={session.user.id}
                  />
                ) : (
                  <RaidPartiesScreen onBack={() => setFocusView("hub")} onOpenParty={setSelectedPartyId} userId={session.user.id} />
                )
              ) : null}

              <View style={[styles.focusPane, (currentTab !== "focus" || focusView !== "timer") && styles.hiddenPane]}>
                <RaidScreen
                key={raidScreenKey}
                initialTaskId={initialRaidTaskId}
                onBackToDashboard={returnToFocusHub}
                onBackToParty={returnToCompletedParty}
                onCompleteRaid={handleRaidComplete}
                groupRaidLabel={groupRaidTarget ? `${groupRaidTarget.groupName} vs ${groupRaidTarget.bossName}` : null}
                groupRaidId={groupRaidTarget?.groupRaidId ?? null}
                groupBossName={groupRaidTarget?.bossName ?? null}
                groupBossCurrentHp={groupRaidTarget?.bossCurrentHp ?? null}
                groupBossMaxHp={groupRaidTarget?.bossMaxHp ?? null}
                onCancelGroupRaidTarget={() => {
                  setGroupRaidTarget(null);
                  void saveGroupRaidTarget(null);
                }}
                onInitialTaskConsumed={clearInitialRaidTask}
                onStartAnotherGroupRaid={startAnotherPartyFocus}
                tasks={tasks}
                />
              </View>
            </View>
            {!isDesktop ? renderTabBar() : null}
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
        </View>
      </SafeAreaView>
      <LevelUpModal
        level={levelUpData.level}
        newAchievement={levelUpData.newAchievement}
        onDismiss={() => setShowLevelUp(false)}
        visible={showLevelUp}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  background: {
    backgroundColor: colors.background,
    flex: 1
  },
  mobileBackdrop: {
    ...StyleSheet.absoluteFillObject,
    height: "100%",
    width: "100%"
  },
  desktopRail: {
    bottom: 0,
    height: "100%",
    position: "absolute",
    top: 0,
    width: 320
  },
  desktopRailLeft: {
    left: 0
  },
  desktopRailRight: {
    right: 0,
    transform: [{ scaleX: -1 }]
  },
  desktopBackdropTint: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(3, 7, 12, 0.38)"
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0, 0, 0, 0.25)"
  },
  safeArea: {
    flex: 1
  },
  appFrame: {
    flex: 1,
    width: "100%"
  },
  appFrameDesktop: {
    alignSelf: "center",
    backgroundColor: "rgba(8, 13, 20, 0.97)",
    borderColor: colors.border,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    maxWidth: 1180,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.55,
    shadowRadius: 28
  },
  keyboardView: {
    flex: 1
  },
  focusPane: {
    flex: 1
  },
  contentArea: {
    flex: 1
  },
  hiddenPane: {
    display: "none"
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
    backgroundColor: "rgba(17, 26, 38, 0.98)",
    borderTopColor: colors.border,
    borderTopWidth: 1,
    flexDirection: "row"
  },
  tabBarDesktop: {
    borderBottomColor: colors.border,
    borderBottomWidth: 1,
    borderTopWidth: 0,
    justifyContent: "center",
    paddingHorizontal: 28
  },
  tabItem: {
    alignItems: "center",
    flex: 1,
    paddingVertical: 12
  },
  tabItemDesktop: {
    flex: 0,
    minWidth: 128,
    paddingHorizontal: 24,
    paddingVertical: 16
  },
  tabItemActive: {
    borderBottomColor: colors.teal,
    borderBottomWidth: 2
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
