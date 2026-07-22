import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";

import { PrimaryButton } from "../components/PrimaryButton";
import { loadCurrentRaidLeaderboard, loadFriendsProgressLeaderboard } from "../services/cooperativeService";
import { colors } from "../theme/colors";
import type { FriendsProgressLeaderboardEntry, RaidLeaderboardEntry } from "../types/cooperative";

type LeaderboardScreenProps = {
  raidId?: string | null;
  mode: "raid" | "friends";
  refreshKey?: number;
};

export function LeaderboardScreen({ raidId = null, mode, refreshKey = 0 }: LeaderboardScreenProps) {
  const [raidEntries, setRaidEntries] = useState<RaidLeaderboardEntry[]>([]);
  const [friendEntries, setFriendEntries] = useState<FriendsProgressLeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    const result = mode === "raid" && raidId
      ? await loadCurrentRaidLeaderboard(raidId)
      : await loadFriendsProgressLeaderboard();
    setMessage(result.errorMessage ?? "");
    if (mode === "raid") setRaidEntries((result.data ?? []) as RaidLeaderboardEntry[]);
    else setFriendEntries((result.data ?? []) as FriendsProgressLeaderboardEntry[]);
    setLoading(false);
  }, [mode, raidId]);

  useEffect(() => {
    void load();
  }, [load, refreshKey]);

  const entries = mode === "raid" ? raidEntries : friendEntries;

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <View style={styles.headerCopy}>
          <Text style={styles.title}>{mode === "raid" ? "Raid Leaderboard" : "Leaderboards"}</Text>
          <Text style={styles.subtitle}>{mode === "raid" ? "Ranked by damage" : "You and accepted friends, ranked by level and total XP"}</Text>
        </View>
        <PrimaryButton loading={loading} onPress={() => void load()} title="Refresh" variant="secondary" />
      </View>

      {loading && entries.length === 0 ? <ActivityIndicator color={colors.teal} /> : null}
      {message ? <Text style={styles.error}>{message}</Text> : null}
      {!loading && entries.length === 0 && !message ? <Text style={styles.empty}>No ranked activity yet.</Text> : null}

      {entries.map((entry) => {
        const raidEntry = mode === "raid" ? (entry as RaidLeaderboardEntry) : null;
        const friendEntry = mode === "friends" ? (entry as FriendsProgressLeaderboardEntry) : null;
        return (
          <View key={entry.user_id} style={[styles.row, entry.is_current_user && styles.currentRow]}>
            <Text style={styles.rank}>#{entry.rank}</Text>
            <View style={styles.nameColumn}>
              <Text style={styles.name}>{entry.username}{entry.is_current_user ? " (You)" : ""}</Text>
              <Text style={styles.meta}>
                {raidEntry
                  ? `${raidEntry.focused_minutes} min · ${raidEntry.completed_sessions} sessions`
                  : `Level ${friendEntry?.level ?? 1} · ${friendEntry?.current_streak ?? 0} day streak`}
              </Text>
            </View>
            <View style={styles.scoreColumn}>
              <Text style={styles.score}>{raidEntry ? raidEntry.total_damage : friendEntry?.total_xp ?? 0}</Text>
              <Text style={styles.scoreLabel}>{raidEntry ? "DMG" : "XP"}</Text>
            </View>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: 8, borderWidth: 1, gap: 10, padding: 14 },
  header: { alignItems: "center", flexDirection: "row", gap: 10, justifyContent: "space-between" },
  headerCopy: { flex: 1 },
  title: { color: colors.text, fontSize: 18, fontWeight: "900" },
  subtitle: { color: colors.textMuted, fontSize: 12, marginTop: 3 },
  row: { alignItems: "center", borderTopColor: colors.border, borderTopWidth: 1, flexDirection: "row", gap: 10, paddingVertical: 10 },
  currentRow: { backgroundColor: colors.goldSoft },
  rank: { color: colors.tealDark, fontSize: 15, fontWeight: "900", width: 35 },
  nameColumn: { flex: 1 },
  name: { color: colors.text, fontSize: 14, fontWeight: "800" },
  meta: { color: colors.textMuted, fontSize: 11, marginTop: 2 },
  score: { color: colors.navy, fontSize: 18, fontWeight: "900" },
  scoreColumn: { alignItems: "flex-end", minWidth: 58 },
  scoreLabel: { color: colors.textMuted, fontSize: 9, fontWeight: "900", marginTop: 1 },
  error: { color: colors.danger, fontSize: 13, lineHeight: 18 },
  empty: { color: colors.textMuted, fontSize: 13 }
});
