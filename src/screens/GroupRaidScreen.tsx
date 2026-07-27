import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Image, StyleSheet, Text, View } from "react-native";

import { BossHealthBar } from "../components/BossHealthBar";
import { PrimaryButton } from "../components/PrimaryButton";
import { useGroupRaidRealtime } from "../hooks/useGroupRaidRealtime";
import { loadGroupRaid, loadGroupRaidContributions } from "../services/cooperativeService";
import { colors } from "../theme/colors";
import type { GroupRaid, GroupRaidContribution, GroupRaidTarget } from "../types/cooperative";
import { LeaderboardScreen } from "./LeaderboardScreen";

const partyTitanScene = require("../../assets/raid-scenes/party-titan.png");

type GroupRaidScreenProps = {
  initialRaid: GroupRaid;
  groupName: string;
  onStartFocus: (target: GroupRaidTarget) => void;
};

export function GroupRaidScreen({ initialRaid, groupName, onStartFocus }: GroupRaidScreenProps) {
  const [raid, setRaid] = useState(initialRaid);
  const [contributions, setContributions] = useState<GroupRaidContribution[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  const refresh = useCallback(async () => {
    const [raidResult, contributionsResult] = await Promise.all([
      loadGroupRaid(initialRaid.id),
      loadGroupRaidContributions(initialRaid.id)
    ]);
    if (raidResult.data) setRaid(raidResult.data);
    setContributions(contributionsResult.data ?? []);
    setMessage(raidResult.errorMessage ?? contributionsResult.errorMessage ?? "");
    setRefreshKey((current) => current + 1);
    setLoading(false);
  }, [initialRaid.id]);

  useEffect(() => {
    setRaid(initialRaid);
    setLoading(true);
    void refresh();
  }, [initialRaid, refresh]);

  const connectionStatus = useGroupRaidRealtime(initialRaid.id, refresh);
  const statusColor = connectionStatus === "connected" ? colors.success : connectionStatus === "offline" ? colors.danger : colors.gold;

  return (
    <View style={styles.container}>
      <View style={styles.bossCard}>
        <View style={styles.sceneFrame}>
          <Image resizeMode="cover" source={partyTitanScene} style={styles.sceneArtwork} />
          <View style={styles.sceneBadge}><Text style={styles.sceneBadgeText}>Cooperative Raid</Text></View>
        </View>
        <View style={styles.bossHeader}>
          <View>
            <Text style={styles.eyebrow}>Shared Party Boss</Text>
            <Text style={styles.bossName}>{raid.boss_name}</Text>
          </View>
          <View style={[styles.statusBadge, { borderColor: statusColor }]}>
            <Text style={[styles.statusText, { color: statusColor }]}>{connectionStatus}</Text>
          </View>
        </View>
        <BossHealthBar currentHp={raid.current_hp} maxHp={raid.max_hp} />
        <Text style={styles.meta}>Status: {raid.status} · Live update {raid.version}</Text>
        {raid.status === "active" ? (
          <PrimaryButton
            onPress={() => onStartFocus({
              groupId: raid.raid_group_id,
              groupName,
              groupRaidId: raid.id,
              bossName: raid.boss_name,
              bossCurrentHp: raid.current_hp,
              bossMaxHp: raid.max_hp
            })}
            title="Start Party Focus"
            variant="secondary"
          />
        ) : (
          <Text style={styles.complete}>Raid complete. Party rewards were distributed once to all current members.</Text>
        )}
      </View>

      {loading ? <ActivityIndicator color={colors.teal} /> : null}
      {message ? <Text style={styles.error}>{message}</Text> : null}

      <View style={styles.feedCard}>
        <Text style={styles.cardTitle}>Contribution Feed</Text>
        {contributions.length === 0 ? <Text style={styles.empty}>Complete a valid focus session to land the first hit.</Text> : null}
        {contributions.map((contribution) => (
          <View key={contribution.id} style={styles.feedRow}>
            <View style={styles.feedCopy}>
              <Text style={styles.feedName}>{contribution.profile?.username ?? "Party member"}</Text>
              <Text style={styles.feedMeta}>{contribution.focused_minutes} focused min</Text>
            </View>
            <Text style={styles.damage}>-{contribution.damage_dealt} HP</Text>
          </View>
        ))}
      </View>

      <LeaderboardScreen mode="raid" raidId={raid.id} refreshKey={refreshKey} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 14 },
  bossCard: { backgroundColor: "#111827", borderColor: "#475569", borderRadius: 8, borderWidth: 1, gap: 14, padding: 16 },
  sceneFrame: { aspectRatio: 16 / 9, backgroundColor: colors.navy, borderColor: "#64748b", borderRadius: 8, borderWidth: 1, overflow: "hidden", position: "relative", width: "100%" },
  sceneArtwork: { ...StyleSheet.absoluteFillObject, height: "100%", width: "100%" },
  sceneBadge: { backgroundColor: "rgba(15, 23, 42, 0.9)", borderColor: colors.gold, borderRadius: 8, borderWidth: 1, left: 10, paddingHorizontal: 10, paddingVertical: 7, position: "absolute", top: 10 },
  sceneBadgeText: { color: "#f8f3df", fontSize: 11, fontWeight: "900", textTransform: "uppercase" },
  bossHeader: { alignItems: "flex-start", flexDirection: "row", gap: 10, justifyContent: "space-between" },
  eyebrow: { color: colors.gold, fontSize: 11, fontWeight: "900", textTransform: "uppercase" },
  bossName: { color: "#ffffff", fontSize: 24, fontWeight: "900", marginTop: 4 },
  meta: { color: "#dbeafe", fontSize: 12 },
  statusBadge: { borderRadius: 999, borderWidth: 1, paddingHorizontal: 9, paddingVertical: 5 },
  statusText: { fontSize: 11, fontWeight: "900", textTransform: "uppercase" },
  complete: { backgroundColor: "#1e3a34", borderRadius: 8, color: "#dcfce7", fontSize: 13, lineHeight: 19, padding: 10 },
  feedCard: { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: 8, borderWidth: 1, gap: 8, padding: 14 },
  cardTitle: { color: colors.text, fontSize: 18, fontWeight: "900" },
  feedRow: { alignItems: "center", borderTopColor: colors.border, borderTopWidth: 1, flexDirection: "row", paddingTop: 9 },
  feedCopy: { flex: 1 },
  feedName: { color: colors.text, fontSize: 14, fontWeight: "800" },
  feedMeta: { color: colors.textMuted, fontSize: 11, marginTop: 2 },
  damage: { color: colors.danger, fontSize: 16, fontWeight: "900" },
  empty: { color: colors.textMuted, fontSize: 13 },
  error: { backgroundColor: colors.dangerSoft, borderRadius: 8, color: colors.danger, fontSize: 13, padding: 10 }
});
