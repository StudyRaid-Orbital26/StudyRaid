import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import { AppInput } from "../components/AppInput";
import { AppLogo } from "../components/AppLogo";
import { PrimaryButton } from "../components/PrimaryButton";
import {
  createRaidGroup,
  joinRaidGroupByCode,
  loadPendingRaidGroupInvitations,
  loadRaidGroups,
  respondToRaidGroupInvitation
} from "../services/cooperativeService";
import { colors } from "../theme/colors";
import type { RaidGroupInvitation, RaidGroupSummary } from "../types/cooperative";

type RaidPartiesScreenProps = {
  userId: string;
  onOpenParty: (groupId: string) => void;
  onBack: () => void;
};

export function RaidPartiesScreen({ userId, onOpenParty, onBack }: RaidPartiesScreenProps) {
  const [groups, setGroups] = useState<RaidGroupSummary[]>([]);
  const [invitations, setInvitations] = useState<RaidGroupInvitation[]>([]);
  const [partyName, setPartyName] = useState("");
  const [inviteCode, setInviteCode] = useState("");
  const [loading, setLoading] = useState(true);
  const [working, setWorking] = useState(false);
  const [message, setMessage] = useState("");
  const [showPartyForm, setShowPartyForm] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const [groupsResult, invitationsResult] = await Promise.all([
      loadRaidGroups(userId),
      loadPendingRaidGroupInvitations(userId)
    ]);
    setGroups(groupsResult.data ?? []);
    setInvitations(invitationsResult.data ?? []);
    setMessage(groupsResult.errorMessage ?? invitationsResult.errorMessage ?? "");
    setLoading(false);
  }, [userId]);

  useEffect(() => {
    void load();
  }, [load]);

  async function create() {
    setWorking(true);
    const result = await createRaidGroup(partyName);
    setMessage(result.errorMessage ?? "Party created.");
    if (result.data) {
      setPartyName("");
      await load();
      onOpenParty(result.data.id);
    }
    setWorking(false);
  }

  async function join() {
    setWorking(true);
    const result = await joinRaidGroupByCode(inviteCode);
    setMessage(result.errorMessage ?? "Party joined.");
    if (result.data) {
      setInviteCode("");
      await load();
      onOpenParty(result.data.id);
    }
    setWorking(false);
  }

  async function respond(invitationId: string, accept: boolean) {
    setWorking(true);
    const result = await respondToRaidGroupInvitation(invitationId, accept);
    setMessage(result.errorMessage ?? (accept ? "Party joined." : "Invitation rejected."));
    await load();
    setWorking(false);
  }

  return (
    <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      <View style={styles.header}>
        <AppLogo compact />
        <PrimaryButton loading={loading} onPress={() => void load()} title="Refresh" variant="secondary" />
      </View>
      <View style={styles.hero}>
        <Text style={styles.eyebrow}>Party Raid</Text>
        <Text style={styles.title}>Choose Your Party</Text>
        <Text style={styles.subtitle}>Open a party to invite friends, start a shared boss, or join the fight.</Text>
      </View>

      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <Text style={styles.cardTitle}>Your Parties</Text>
          <Pressable onPress={() => setShowPartyForm(!showPartyForm)} style={styles.addButton}>
            <Text style={styles.addButtonText}>{showPartyForm ? "✕" : "+"}</Text>
          </Pressable>
        </View>
        {groups.length === 0 ? <Text style={styles.empty}>Create a party or join one with an invite code.</Text> : null}
        {groups.map((group) => (
          <View key={group.id} style={styles.partyCard}>
            <View style={styles.copy}>
              <Text style={styles.itemTitle}>{group.name}</Text>
              <Text style={styles.meta}>{group.memberCount} members · {group.activeRaid ? `${group.activeRaid.boss_name} active` : "Ready for a new boss"}</Text>
            </View>
            <PrimaryButton onPress={() => onOpenParty(group.id)} title="Open" variant="secondary" />
          </View>
        ))}

        {showPartyForm ? (
          <View style={styles.partyFormPanel}>
            <AppInput label="Create a Party" maxLength={60} onChangeText={setPartyName} placeholder="Party name" value={partyName} />
            <PrimaryButton disabled={partyName.trim().length < 2} loading={working} onPress={() => void create()} title="Create Party" variant="secondary" />
            <View style={styles.formDivider} />
            <AppInput autoCapitalize="characters" label="Join with Invite Code" maxLength={12} onChangeText={setInviteCode} placeholder="12-character invite code" value={inviteCode} />
            <PrimaryButton disabled={inviteCode.trim().length !== 12} loading={working} onPress={() => void join()} title="Join Party" variant="secondary" />
          </View>
        ) : null}
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Pending Invitations</Text>
        {invitations.length === 0 ? <Text style={styles.empty}>No pending party invitations.</Text> : null}
        {invitations.map((invitation) => (
          <View key={invitation.id} style={styles.listRow}>
            <View style={styles.copy}>
              <Text style={styles.itemTitle}>{invitation.group?.name ?? "Raid party"}</Text>
              <Text style={styles.meta}>Invited by {invitation.inviter?.username ?? "a friend"}</Text>
            </View>
            <View style={styles.actions}>
              <PrimaryButton disabled={working} onPress={() => void respond(invitation.id, true)} title="Accept" />
              <PrimaryButton disabled={working} onPress={() => void respond(invitation.id, false)} title="Reject" variant="secondary" />
            </View>
          </View>
        ))}
      </View>

      {message ? <Text style={styles.message}>{message}</Text> : null}
      {loading ? <ActivityIndicator color={colors.teal} /> : null}
      <PrimaryButton onPress={onBack} title="Choose Another Raid" variant="secondary" />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { gap: 14, padding: 20, paddingBottom: 40 },
  header: { alignItems: "center", flexDirection: "row", justifyContent: "space-between" },
  hero: { backgroundColor: colors.surfaceSoft, borderColor: colors.gold, borderRadius: 8, borderWidth: 1, padding: 18 },
  eyebrow: { color: colors.gold, fontSize: 12, fontWeight: "900", textTransform: "uppercase" },
  title: { color: "#ffffff", fontSize: 25, fontWeight: "900", marginTop: 6 },
  subtitle: { color: "#dbeafe", fontSize: 13, lineHeight: 19, marginTop: 7 },
  card: { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: 8, borderWidth: 1, gap: 10, padding: 14 },
  cardTitle: { color: colors.text, fontSize: 22, fontWeight: "900" },
  cardHeader: { alignItems: "center", flexDirection: "row", justifyContent: "space-between", marginBottom: 8 },
  addButton: { alignItems: "center", backgroundColor: colors.teal, borderRadius: 8, height: 32, justifyContent: "center", width: 32 },
  addButtonText: { color: "#ffffff", fontSize: 20, fontWeight: "700", lineHeight: 24 },
  partyFormPanel: { borderTopColor: colors.border, borderTopWidth: 1, gap: 0, marginTop: 12, paddingTop: 12 },
  formDivider: { height: 12 },
  listRow: { alignItems: "center", borderTopColor: colors.border, borderTopWidth: 1, gap: 10, paddingTop: 10 },
  partyCard: { alignItems: "center", borderTopColor: colors.border, borderTopWidth: 1, flexDirection: "row", gap: 10, paddingTop: 10 },
  copy: { flex: 1 },
  itemTitle: { color: colors.text, fontSize: 15, fontWeight: "900" },
  meta: { color: colors.textMuted, fontSize: 12, marginTop: 3 },
  actions: { flexDirection: "row", gap: 8 },
  empty: { color: colors.textMuted, fontSize: 13 },
  message: { backgroundColor: colors.surfaceSoft, borderRadius: 8, color: colors.navy, fontSize: 13, padding: 10 }
});
