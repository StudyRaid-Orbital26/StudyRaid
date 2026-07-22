import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Alert, ScrollView, StyleSheet, Text, View } from "react-native";

import { AppInput } from "../components/AppInput";
import { AppLogo } from "../components/AppLogo";
import { PrimaryButton } from "../components/PrimaryButton";
import {
  cancelFriendRequest,
  loadSocialSnapshot,
  removeFriend,
  respondToFriendRequest,
  searchProfileByExactUsername,
  sendFriendRequest
} from "../services/cooperativeService";
import { colors } from "../theme/colors";
import type { PublicProfile, SocialSnapshot } from "../types/cooperative";
import { LeaderboardScreen } from "./LeaderboardScreen";

type FriendsScreenProps = { userId: string };

const emptySnapshot: SocialSnapshot = { incoming: [], outgoing: [], friends: [] };

export function FriendsScreen({ userId }: FriendsScreenProps) {
  const [snapshot, setSnapshot] = useState<SocialSnapshot>(emptySnapshot);
  const [username, setUsername] = useState("");
  const [searchResult, setSearchResult] = useState<PublicProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [working, setWorking] = useState(false);
  const [message, setMessage] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    const result = await loadSocialSnapshot(userId);
    setSnapshot(result.data ?? emptySnapshot);
    setMessage(result.errorMessage ?? "");
    setLoading(false);
  }, [userId]);

  useEffect(() => {
    void load();
  }, [load]);

  async function search() {
    setWorking(true);
    setSearchResult(null);
    const result = await searchProfileByExactUsername(username);
    setSearchResult(result.data);
    setMessage(result.errorMessage ?? "");
    setWorking(false);
  }

  async function act(action: () => Promise<{ errorMessage: string | null }>, success: string) {
    setWorking(true);
    const result = await action();
    setMessage(result.errorMessage ?? success);
    if (!result.errorMessage) {
      setSearchResult(null);
      await load();
    }
    setWorking(false);
  }

  return (
    <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      <View style={styles.header}>
        <AppLogo compact />
        <PrimaryButton loading={loading} onPress={() => void load()} title="Refresh" variant="secondary" />
      </View>

      <View style={styles.hero}>
        <Text style={styles.eyebrow}>Study Network</Text>
        <Text style={styles.heroTitle}>Friends</Text>
        <Text style={styles.heroText}>Find classmates by exact username. Email addresses are never exposed.</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Find a Friend</Text>
        <AppInput autoCapitalize="none" label="Exact username" onChangeText={setUsername} value={username} />
        <PrimaryButton loading={working} onPress={() => void search()} title="Search" />
        {searchResult ? (
          <View style={styles.resultRow}>
            <Text style={styles.name}>{searchResult.username}</Text>
            <PrimaryButton
              disabled={working}
              onPress={() => void act(() => sendFriendRequest(searchResult.user_id), "Friend request sent.")}
              title="Add Friend"
              variant="secondary"
            />
          </View>
        ) : null}
      </View>

      {message ? <Text style={[styles.message, message.toLowerCase().includes("not") && styles.error]}>{message}</Text> : null}
      {loading ? <ActivityIndicator color={colors.teal} /> : null}

      <Section title={`Incoming Requests (${snapshot.incoming.length})`} empty="No incoming requests.">
        {snapshot.incoming.map((request) => (
          <View key={request.id} style={styles.listRow}>
            <Text style={styles.name}>{request.sender?.username ?? "StudyRaid user"}</Text>
            <View style={styles.actions}>
              <PrimaryButton disabled={working} onPress={() => void act(() => respondToFriendRequest(request.id, true), "Friend added.")} title="Accept" />
              <PrimaryButton disabled={working} onPress={() => void act(() => respondToFriendRequest(request.id, false), "Request rejected.")} title="Reject" variant="secondary" />
            </View>
          </View>
        ))}
      </Section>

      <Section title={`Outgoing Requests (${snapshot.outgoing.length})`} empty="No outgoing requests.">
        {snapshot.outgoing.map((request) => (
          <View key={request.id} style={styles.listRow}>
            <Text style={styles.name}>{request.receiver?.username ?? "StudyRaid user"}</Text>
            <PrimaryButton disabled={working} onPress={() => void act(() => cancelFriendRequest(request.id), "Request cancelled.")} title="Cancel" variant="secondary" />
          </View>
        ))}
      </Section>

      <Section title={`Accepted Friends (${snapshot.friends.length})`} empty="No accepted friends yet.">
        {snapshot.friends.map((friend) => (
          <View key={friend.friendshipId} style={styles.listRow}>
            <Text style={styles.name}>{friend.username}</Text>
            <PrimaryButton
              disabled={working}
              onPress={() => Alert.alert("Remove friend?", `Remove ${friend.username} from your friends?`, [
                { text: "Keep", style: "cancel" },
                { text: "Remove", style: "destructive", onPress: () => void act(() => removeFriend(friend.userId), "Friend removed.") }
              ])}
              title="Remove"
              variant="danger"
            />
          </View>
        ))}
      </Section>

      <LeaderboardScreen mode="friends" refreshKey={snapshot.friends.length} />
    </ScrollView>
  );
}

function Section({ title, empty, children }: { title: string; empty: string; children: React.ReactNode }) {
  const hasChildren = Array.isArray(children) ? children.length > 0 : Boolean(children);
  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>{title}</Text>
      {hasChildren ? children : <Text style={styles.empty}>{empty}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 14, padding: 20, paddingBottom: 40 },
  header: { alignItems: "center", flexDirection: "row", justifyContent: "space-between" },
  hero: { backgroundColor: colors.navy, borderRadius: 8, padding: 18 },
  eyebrow: { color: colors.gold, fontSize: 12, fontWeight: "900", textTransform: "uppercase" },
  heroTitle: { color: "#ffffff", fontSize: 25, fontWeight: "900", marginTop: 6 },
  heroText: { color: "#dbeafe", fontSize: 13, lineHeight: 19, marginTop: 6 },
  card: { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: 8, borderWidth: 1, gap: 10, padding: 14 },
  cardTitle: { color: colors.text, fontSize: 18, fontWeight: "900" },
  resultRow: { alignItems: "center", borderTopColor: colors.border, borderTopWidth: 1, flexDirection: "row", justifyContent: "space-between", paddingTop: 10 },
  listRow: { alignItems: "center", borderTopColor: colors.border, borderTopWidth: 1, flexDirection: "row", gap: 10, justifyContent: "space-between", paddingTop: 10 },
  name: { color: colors.text, flex: 1, fontSize: 15, fontWeight: "800" },
  actions: { flexDirection: "row", gap: 8 },
  message: { backgroundColor: colors.successSoft, borderRadius: 8, color: colors.success, fontSize: 13, padding: 10 },
  error: { backgroundColor: colors.dangerSoft, color: colors.danger },
  empty: { color: colors.textMuted, fontSize: 13 }
});
