import { StyleSheet, Text, View } from "react-native";

import { PrimaryButton } from "../components/PrimaryButton";
import { colors } from "../theme/colors";
import type { RaidResult, UserProgress } from "../types/raid";

type RaidResultScreenProps = {
  result: RaidResult;
  progress: UserProgress | null;
  saveMessage: string | null;
  onBackToDashboard: () => void;
  onStartAnotherRaid: () => void;
};

export function RaidResultScreen({
  result,
  progress,
  saveMessage,
  onBackToDashboard,
  onStartAnotherRaid
}: RaidResultScreenProps) {
  return (
    <View style={styles.container}>
      <View style={[styles.resultHero, result.bossDefeated ? styles.clearedHero : styles.failedHero]}>
        <Text style={styles.eyebrow}>Solo Raid Result</Text>
        <Text style={styles.title}>{result.bossDefeated ? "RAID CLEARED" : "RAID INCOMPLETE"}</Text>
        <Text style={styles.subtitle}>
          {result.bossDefeated
            ? `${result.bossName} defeated. XP secured.`
            : "Try a shorter session or avoid interruptions next time."}
        </Text>
      </View>

      <View style={styles.card}>
        <ResultRow label="Task" value={result.taskTitle} />
        <ResultRow label="Module" value={result.moduleCode ?? "Free study"} />
        <ResultRow label="Duration" value={`${Math.round(result.focusedSeconds / 60)} / ${result.durationMinutes} min`} />
        <ResultRow label="Interruptions" value={`${result.interruptions}`} />
        <ResultRow label="Damage dealt" value={`${result.damageDealt}`} />
        <ResultRow label="Boss defeated" value={result.bossDefeated ? "Yes" : "No"} />
        {!result.bossDefeated ? <ResultRow label="Boss HP remaining" value={`${result.bossRemainingHp}`} /> : null}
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
        </View>
      ) : null}

      <View style={styles.actions}>
        <PrimaryButton onPress={onBackToDashboard} style={styles.actionButton} title="Back to Dashboard" />
        <PrimaryButton
          onPress={onStartAnotherRaid}
          style={styles.actionButton}
          title="Start Another Raid"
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
