import { useEffect, useMemo, useRef, useState } from "react";
import { ActivityIndicator, AppState, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import { BattleCard } from "../components/BattleCard";
import { DecorativeRail } from "../components/DecorativeRail";
import { PrimaryButton } from "../components/PrimaryButton";
import { RaidStatsCard } from "../components/RaidStatsCard";
import { SectionDivider } from "../components/SectionDivider";
import { colors } from "../theme/colors";
import type { Boss, RaidResult, RaidSaveResult } from "../types/raid";
import type { Task } from "../types/task";
import { buildRaidResult, buildRaidState, generateBossForTask } from "../utils/raid";
import { createCompletionKey } from "../utils/identity";
import { RaidResultScreen } from "./RaidResultScreen";

type RaidScreenProps = {
  tasks: Task[];
  initialTaskId: string | null;
  onInitialTaskConsumed: () => void;
  onCompleteRaid: (result: RaidResult) => Promise<RaidSaveResult>;
  onBackToDashboard: () => void;
  onBackToParty?: () => void;
  onStartAnotherGroupRaid?: () => void;
  groupRaidLabel?: string | null;
  groupRaidId?: string | null;
  groupBossName?: string | null;
  groupBossCurrentHp?: number | null;
  groupBossMaxHp?: number | null;
  onCancelGroupRaidTarget?: () => void;
};

type RaidMode = "setup" | "active" | "result";

const durationOptions = [15, 25, 45, 60];

export function RaidScreen({
  tasks,
  initialTaskId,
  onInitialTaskConsumed,
  onCompleteRaid,
  onBackToDashboard,
  onBackToParty,
  onStartAnotherGroupRaid,
  groupRaidLabel = null,
  groupRaidId = null,
  groupBossName = null,
  groupBossCurrentHp = null,
  groupBossMaxHp = null,
  onCancelGroupRaidTarget
}: RaidScreenProps) {
  const availableTasks = useMemo(() => tasks.filter((task) => task.status !== "completed"), [tasks]);
  const [mode, setMode] = useState<RaidMode>("setup");
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(initialTaskId);
  const [durationMinutes, setDurationMinutes] = useState(25);
  const [boss, setBoss] = useState<Boss | null>(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [uninterruptedSeconds, setUninterruptedSeconds] = useState(0);
  const [interruptions, setInterruptions] = useState(0);
  const [paused, setPaused] = useState(false);
  const [result, setResult] = useState<RaidResult | null>(null);
  const [saveState, setSaveState] = useState<RaidSaveResult>({ progress: null, focusSessionId: null, errorMessage: null });
  const [saving, setSaving] = useState(false);
  const [interruptionMessage, setInterruptionMessage] = useState("");
  const [confirmingEarlyEnd, setConfirmingEarlyEnd] = useState(false);
  const startTimeRef = useRef<Date | null>(null);
  const completionKeyRef = useRef(createCompletionKey());
  const finishingRef = useRef(false);
  const appStateRef = useRef(AppState.currentState);
  const lastInterruptionAtRef = useRef(0);
  const pausedBeforeEndConfirmationRef = useRef(false);

  const selectedTask = availableTasks.find((task) => task.id === selectedTaskId) ?? null;
  const raidState = boss ? buildRaidState(boss, elapsedSeconds, uninterruptedSeconds, interruptions) : null;
  const plannedSeconds = durationMinutes * 60;

  useEffect(() => {
    if (initialTaskId) {
      setSelectedTaskId(initialTaskId);
      setMode("setup");
      onInitialTaskConsumed();
    }
  }, [initialTaskId, onInitialTaskConsumed]);

  useEffect(() => {
    if (mode !== "active" || paused || finishingRef.current) return;

    const timerId = setInterval(() => {
      setElapsedSeconds((current) => current + 1);
      setUninterruptedSeconds((current) => current + 1);
    }, 1000);

    return () => clearInterval(timerId);
  }, [mode, paused]);

  useEffect(() => {
    if (mode === "active" && elapsedSeconds >= plannedSeconds && !finishingRef.current) {
      void finishRaid();
    }
  }, [elapsedSeconds, mode, plannedSeconds]);

  useEffect(() => {
    const listener = AppState.addEventListener("change", (nextState) => {
      const wasActive = appStateRef.current === "active";
      appStateRef.current = nextState;

      if (mode !== "active" || paused || !wasActive || nextState === "active") {
        return;
      }

      const now = Date.now();
      if (now - lastInterruptionAtRef.current < 5000) {
        return;
      }

      lastInterruptionAtRef.current = now;
      setInterruptions((current) => current + 1);
      setUninterruptedSeconds(0);
      setPaused(true);
      setInterruptionMessage("Interruption detected. Combo reset. Resume when ready.");
    });

    return () => listener.remove();
  }, [mode, paused]);

  function formatTime(seconds: number) {
    const safeSeconds = Math.max(0, seconds);
    const minutes = Math.floor(safeSeconds / 60).toString().padStart(2, "0");
    const remainingSeconds = (safeSeconds % 60).toString().padStart(2, "0");
    return `${minutes}:${remainingSeconds}`;
  }

  function startRaid() {
    const nextBoss = generateBossForTask(selectedTask, durationMinutes);
    startTimeRef.current = new Date();
    finishingRef.current = false;
    setBoss(nextBoss);
    setElapsedSeconds(0);
    setUninterruptedSeconds(0);
    setInterruptions(0);
    setPaused(false);
    setInterruptionMessage("");
    setConfirmingEarlyEnd(false);
    setResult(null);
    completionKeyRef.current = createCompletionKey();
    setSaveState({ progress: null, focusSessionId: null, errorMessage: null });
    setMode("active");
  }

  async function finishRaid() {
    if (!boss || !startTimeRef.current || finishingRef.current) return;

    finishingRef.current = true;
    setPaused(true);

    const nextResult = buildRaidResult({
      completionKey: completionKeyRef.current,
      intendedGroupRaidId: groupRaidId,
      boss,
      task: selectedTask,
      durationMinutes,
      focusedSeconds: elapsedSeconds,
      uninterruptedSeconds,
      interruptions,
      startedAt: startTimeRef.current
    });

    setResult(nextResult);
    setMode("result");
    await persistResult(nextResult);
    startTimeRef.current = null;
  }

  function requestFinishRaid() {
    if (!groupRaidId || elapsedSeconds >= plannedSeconds) {
      void finishRaid();
      return;
    }

    pausedBeforeEndConfirmationRef.current = paused;
    setPaused(true);
    setConfirmingEarlyEnd(true);
  }

  function keepFocusing() {
    setConfirmingEarlyEnd(false);
    setPaused(pausedBeforeEndConfirmationRef.current);
  }

  function confirmEarlyEnd() {
    setConfirmingEarlyEnd(false);
    void finishRaid();
  }

  async function persistResult(resultToSave: RaidResult) {
    setSaving(true);
    const saved = await onCompleteRaid(resultToSave);
    setSaveState(saved);
    setSaving(false);
  }

  function resetForAnotherRaid() {
    finishingRef.current = false;
    setBoss(null);
    setElapsedSeconds(0);
    setUninterruptedSeconds(0);
    setInterruptions(0);
    setPaused(false);
    setInterruptionMessage("");
    setConfirmingEarlyEnd(false);
    setResult(null);
    setSaveState({ progress: null, focusSessionId: null, errorMessage: null });
    setMode("setup");
  }

  if (mode === "result" && result) {
    const cooperativeResult = Boolean(result.intendedGroupRaidId);
    return (
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        {saving ? (
          <View style={styles.savingBox}>
            <ActivityIndicator color={colors.teal} />
            <Text style={styles.savingText}>Saving raid result...</Text>
          </View>
        ) : null}
        <RaidResultScreen
          cooperativeBossName={groupBossName ?? "Party Titan"}
          isCooperative={cooperativeResult}
          onBackToDashboard={cooperativeResult && onBackToParty ? onBackToParty : onBackToDashboard}
          onStartAnotherRaid={cooperativeResult && onStartAnotherGroupRaid ? onStartAnotherGroupRaid : resetForAnotherRaid}
          onRetrySave={saveState.errorMessage && saveState.retryable !== false ? () => void persistResult(result) : undefined}
          progress={saveState.progress}
          result={result}
          retrying={saving}
          saveMessage={saveState.errorMessage}
        />
      </ScrollView>
    );
  }

  if (mode === "active" && boss && raidState) {
    const secondsRemaining = Math.max(0, plannedSeconds - elapsedSeconds);

    return (
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <BattleCard
          boss={boss}
          bossRemainingHp={raidState.bossRemainingHp}
          cooperativeBoss={groupRaidId ? {
            name: groupBossName ?? "Party Titan",
            currentHp: groupBossCurrentHp ?? undefined,
            maxHp: groupBossMaxHp ?? undefined
          } : null}
        />

        <View style={styles.timerCard}>
          <Text style={styles.timerLabel}>{paused ? "Paused" : "Focus Timer"}</Text>
          <Text style={styles.timerDisplay}>{formatTime(secondsRemaining)}</Text>
          <Text style={styles.timerSubtext}>
            {raidState.bossRemainingHp <= 0
              ? "Boss defeated. Keep focusing for bonus damage."
              : interruptionMessage || `${formatTime(elapsedSeconds)} focused`}
          </Text>
        </View>

        <View style={styles.taskCard}>
          <Text style={styles.taskLabel}>Current Task</Text>
          <Text style={styles.taskTitle}>{selectedTask?.title ?? "Free Study"}</Text>
          {selectedTask?.module_code ? <Text style={styles.taskMeta}>{selectedTask.module_code}</Text> : null}
        </View>

        <RaidStatsCard
          comboMultiplier={raidState.comboMultiplier}
          damageDealt={raidState.damageDealt}
          interruptions={interruptions}
        />

        {confirmingEarlyEnd ? (
          <View accessibilityLiveRegion="polite" style={styles.endConfirmation}>
            <Text style={styles.endConfirmationEyebrow}>End Party Focus early?</Text>
            <Text style={styles.endConfirmationText}>
              {elapsedSeconds < 60
                ? "Party damage requires at least one focused minute. The focus session remains saved, but it cannot contribute damage to the Party Raid."
                : `Your ${Math.floor(elapsedSeconds / 60)} focused minute${Math.floor(elapsedSeconds / 60) === 1 ? "" : "s"} will be saved and converted into party damage.`}
            </Text>
            <View style={styles.actions}>
              <PrimaryButton onPress={keepFocusing} style={styles.actionButton} title="Keep Focusing" variant="secondary" />
              <PrimaryButton onPress={confirmEarlyEnd} style={styles.actionButton} title="End Party Focus" variant="danger" />
            </View>
          </View>
        ) : (
          <View style={styles.actions}>
            <PrimaryButton
              onPress={() => {
                setPaused((current) => {
                  const nextPaused = !current;
                  if (!nextPaused) {
                    setInterruptionMessage("");
                  }
                  return nextPaused;
                });
              }}
              style={styles.actionButton}
              title={paused ? "Resume Session" : "Pause Session"}
              variant="secondary"
            />
            <PrimaryButton
              onPress={requestFinishRaid}
              style={styles.actionButton}
              title="End Raid"
              variant="danger"
            />
          </View>
        )}
      </ScrollView>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      <View style={styles.hero}>
        <Text style={styles.eyebrow}>{groupRaidLabel ? "Party Focus" : "Solo Raid"}</Text>
        <Text style={styles.title}>Dungeon Focus Run</Text>
        <Text style={styles.subtitle}>
          {groupRaidLabel
            ? `Focus for at least one minute. Your actual focused time will contribute to ${groupRaidLabel}.`
            : "Choose a task, start the timer, and convert focused minutes into raid damage."}
        </Text>
      </View>
      {groupRaidLabel && onCancelGroupRaidTarget ? (
        <PrimaryButton onPress={onCancelGroupRaidTarget} title="Use Solo Raid Instead" variant="secondary" />
      ) : null}

      <DecorativeRail />

      <View style={styles.panel}>
        <Text style={styles.panelTitle}>Session Length</Text>
        <View style={styles.optionRow}>
          {durationOptions.map((minutes) => {
            const selected = durationMinutes === minutes;

            return (
              <Pressable
                key={minutes}
                onPress={() => setDurationMinutes(minutes)}
                style={[styles.durationOption, selected && styles.optionSelected]}
              >
                <Text style={[styles.optionText, selected && styles.optionTextSelected]}>{minutes}m</Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={styles.panel}>
        <Text style={styles.panelTitle}>Raid Task</Text>
        <View style={styles.taskOptions}>
          <Pressable
            onPress={() => setSelectedTaskId(null)}
            style={[styles.taskOption, selectedTaskId === null && styles.optionSelected]}
          >
            <Text style={[styles.taskOptionCode, selectedTaskId === null && styles.optionTextSelected]}>
              Free Raid
            </Text>
            <Text style={[styles.taskOptionTitle, selectedTaskId === null && styles.optionTextSelected]}>
              Study without linking a task
            </Text>
          </Pressable>

          {availableTasks.map((task) => {
            const selected = selectedTaskId === task.id;

            return (
              <Pressable
                key={task.id}
                onPress={() => setSelectedTaskId(task.id)}
                style={[styles.taskOption, selected && styles.optionSelected]}
              >
                <Text style={[styles.taskOptionCode, selected && styles.optionTextSelected]}>
                  {task.module_code}
                </Text>
                <Text style={[styles.taskOptionTitle, selected && styles.optionTextSelected]}>{task.title}</Text>
              </Pressable>
            );
          })}
        </View>

        {availableTasks.length === 0 ? (
          <Text style={styles.emptyText}>No open tasks yet. You can still start a free study raid.</Text>
        ) : null}
      </View>

      <SectionDivider />
      <PrimaryButton onPress={startRaid} title="Start Raid" />
      <PrimaryButton onPress={onBackToDashboard} title="Choose Another Raid" variant="secondary" />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 14,
    padding: 20,
    paddingBottom: 40
  },
  hero: {
    backgroundColor: colors.surfaceSoft,
    borderColor: colors.gold,
    borderRadius: 8,
    borderWidth: 1,
    padding: 18
  },
  eyebrow: {
    color: colors.gold,
    fontSize: 12,
    fontWeight: "900",
    letterSpacing: 0,
    marginBottom: 8,
    textTransform: "uppercase"
  },
  title: {
    color: "#ffffff",
    fontSize: 25,
    fontWeight: "900"
  },
  subtitle: {
    color: "#e8e0d0",
    fontSize: 14,
    lineHeight: 20,
    marginTop: 8
  },
  panel: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 8,
    borderWidth: 1,
    padding: 14
  },
  panelTitle: {
    color: colors.text,
    fontSize: 18,
    fontWeight: "900",
    marginBottom: 12
  },
  optionRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8
  },
  durationOption: {
    alignItems: "center",
    backgroundColor: colors.surfaceSoft,
    borderColor: colors.border,
    borderRadius: 8,
    borderWidth: 1,
    flexGrow: 1,
    minWidth: 68,
    paddingHorizontal: 12,
    paddingVertical: 12
  },
  optionSelected: {
    backgroundColor: colors.teal,
    borderColor: colors.teal
  },
  optionText: {
    color: colors.navy,
    fontSize: 14,
    fontWeight: "900"
  },
  optionTextSelected: {
    color: "#ffffff"
  },
  taskOptions: {
    gap: 10
  },
  taskOption: {
    backgroundColor: colors.surfaceSoft,
    borderColor: colors.border,
    borderRadius: 8,
    borderWidth: 1,
    minHeight: 62,
    padding: 12
  },
  taskOptionCode: {
    color: colors.navy,
    fontSize: 13,
    fontWeight: "900",
    marginBottom: 4
  },
  taskOptionTitle: {
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: "700",
    lineHeight: 18
  },
  emptyText: {
    color: colors.navyMuted,
    fontSize: 13,
    lineHeight: 19,
    marginTop: 10
  },
  timerCard: {
    alignItems: "center",
    backgroundColor: "#111827",
    borderColor: "#475569",
    borderRadius: 8,
    borderWidth: 1,
    borderTopColor: "#d99b32",
    borderTopWidth: 3,
    padding: 22
  },
  timerLabel: {
    color: colors.gold,
    fontSize: 12,
    fontWeight: "900",
    letterSpacing: 0,
    marginBottom: 8,
    textTransform: "uppercase"
  },
  timerDisplay: {
    color: "#ffffff",
    fontSize: 58,
    fontWeight: "900",
    letterSpacing: 0
  },
  timerSubtext: {
    color: "#e8e0d0",
    fontSize: 13,
    fontWeight: "700",
    marginTop: 8,
    textAlign: "center"
  },
  taskCard: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 8,
    borderWidth: 1,
    padding: 14
  },
  taskLabel: {
    color: colors.tealDark,
    fontSize: 12,
    fontWeight: "900",
    marginBottom: 5,
    textTransform: "uppercase"
  },
  taskTitle: {
    color: colors.text,
    fontSize: 18,
    fontWeight: "900",
    lineHeight: 24
  },
  taskMeta: {
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: "800",
    marginTop: 5
  },
  actions: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10
  },
  actionButton: {
    flexGrow: 1
  },
  endConfirmation: {
    backgroundColor: colors.surfaceSoft,
    borderColor: colors.gold,
    borderRadius: 8,
    borderWidth: 1,
    gap: 8,
    padding: 14
  },
  endConfirmationEyebrow: {
    color: colors.text,
    fontSize: 16,
    fontWeight: "900"
  },
  endConfirmationText: {
    color: colors.textMuted,
    fontSize: 13,
    lineHeight: 19
  },
  savingBox: {
    alignItems: "center",
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: "row",
    gap: 10,
    justifyContent: "center",
    padding: 12
  },
  savingText: {
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: "800"
  }
});
