import { StyleSheet, Text, View } from "react-native";

import { PrimaryButton } from "../components/PrimaryButton";
import { colors } from "../theme/colors";
import type { RaidResult, UserProgress } from "../types/raid";

type RaidResultScreenProps = {
  result: RaidResult;
  progress: UserProgress | null;
  saveMessage: string | null;
  isCooperative?: boolean;
  cooperativeBossName?: string | null;
  onBackToDashboard: () => void;
  onStartAnotherRaid: () => void;
  onRetrySave?: () => void;
  retrying?: boolean;
};

export function RaidResultScreen({
  result,
  progress,
  saveMessage,
  isCooperative = false,
  cooperativeBossName = null,
  onBackToDashboard,
  onStartAnotherRaid,
  onRetrySave,
  retrying = false
}: RaidResultScreenProps) {
  return (
    <View style={styles.container}>
      <View style={[styles.resultHero, isCooperative || result.bossDefeated ? styles.clearedHero : styles.failedHero]}>
        <Text style={styles.eyebrow}>{isCooperative ? "Cooperative Raid Result" : "Solo Raid Result"}</Text>
        <Text style={styles.title}>{isCooperative ? "FOCUS RECORDED" : result.bossDefeated ? "RAID CLEARED" : "RAID INCOMPLETE"}</Text>
        <Text style={styles.subtitle}>
          {isCooperative
            ? `Your focus attempt for ${cooperativeBossName ?? "Party Titan"} was saved. Valid whole minutes are applied to the shared boss.`
            : result.bossDefeated
            ? `${result.bossName} defeated. XP secured.`
            : "Try a shorter session or avoid interruptions next time."}
        </Text>
      </View>

      <View style={styles.card}>
        <ResultRow label="Task" value={result.taskTitle} />
        <ResultRow label="Module" value={result.moduleCode ?? "Free study"} />
        <ResultRow label="Duration" value={`${Math.round(result.focusedSeconds / 60)} / ${result.durationMinutes} min`} />
        <ResultRow label="Interruptions" value={`${result.interruptions}`} />
        {!isCooperative ? <ResultRow label="Damage dealt" value={`${result.damageDealt}`} /> : null}
        {!isCooperative ? <ResultRow label="Boss defeated" value={result.bossDefeated ? "Yes" : "No"} /> : null}
        {!isCooperative && !result.bossDefeated ? <ResultRow label="Boss HP remaining" value={`${result.bossRemainingHp}`} /> : null}
        <ResultRow label="XP gained" value={`${result.xpGained}`} />
        <ResultRow label="Combo" value={`x${result.comboMultiplier.toFixed(1)}`} />
        {progress ? (
          <>
            <ResultRow label="Level" value={`${progress.level}`} />
            <ResultRow label="Current streak" value={`${progress.current_streak} day${progress.current_streak === 1 ? "" : "s"}`} />
          </>
        ) : null}
      </View>

      {saveMessage ? (
        <View style={styles.warningBox}>
          <Text style={styles.warningText}>{saveMessage}</Text>
          {onRetrySave ? (
            <PrimaryButton loading={retrying} onPress={onRetrySave} title="Retry Saved Completion" variant="secondary" />
          ) : null}
        </View>
      ) : null}

      <View style={styles.actions}>
        <PrimaryButton onPress={onBackToDashboard} style={styles.actionButton} title={isCooperative ? "Back to Party" : "Back to Raid Types"} />
        <PrimaryButton
          onPress={onStartAnotherRaid}
          style={styles.actionButton}
          title={isCooperative ? "Start Another Party Focus" : "Start Another Raid"}
          variant="secondary"
        />
      </View>
    </View>
  );
}

function ResultRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.resultRow}>
      <Text style={styles.resultLabel}>{label}</Text>
      <Text style={styles.resultValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 14
  },
  resultHero: {
    borderRadius: 8,
    padding: 18
  },
  clearedHero: {
    backgroundColor: colors.navy
  },
  failedHero: {
    backgroundColor: "#312e81"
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
    fontSize: 28,
    fontWeight: "900"
  },
  subtitle: {
    color: "#e8e0d0",
    fontSize: 14,
    lineHeight: 20,
    marginTop: 8
  },
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 8,
    borderWidth: 1,
    padding: 14
  },
  resultRow: {
    alignItems: "center",
    borderBottomColor: colors.border,
    borderBottomWidth: 1,
    flexDirection: "row",
    gap: 12,
    justifyContent: "space-between",
    paddingVertical: 10
  },
  resultLabel: {
    color: colors.textMuted,
    flex: 1,
    fontSize: 13,
    fontWeight: "800"
  },
  resultValue: {
    color: colors.navy,
    flex: 1,
    fontSize: 14,
    fontWeight: "900",
    textAlign: "right"
  },
  warningBox: {
    backgroundColor: colors.goldSoft,
    borderColor: colors.gold,
    borderRadius: 8,
    borderWidth: 1,
    gap: 10,
    padding: 12
  },
  warningText: {
    color: colors.navy,
    fontSize: 13,
    fontWeight: "700",
    lineHeight: 19
  },
  actions: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10
  },
  actionButton: {
    flexGrow: 1
  }
});
