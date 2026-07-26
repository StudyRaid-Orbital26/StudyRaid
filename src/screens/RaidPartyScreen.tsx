import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Alert, ScrollView, StyleSheet, Text, View } from "react-native";

import { AppLogo } from "../components/AppLogo";
import { PrimaryButton } from "../components/PrimaryButton";
import {
  createGroupRaid,
  deleteRaidGroup,
  inviteFriendToRaidGroup,
  leaveRaidGroup,
  loadActiveGroupRaid,
  loadRaidGroup,
  loadRaidGroupMembers,
  loadSocialSnapshot,
  removeRaidGroupMember,
  setRaidGroupInviteCode
} from "../services/cooperativeService";
import { colors } from "../theme/colors";
import type { Friend, GroupRaid, GroupRaidTarget, RaidGroup, RaidGroupMember } from "../types/cooperative";
import { GroupRaidScreen } from "./GroupRaidScreen";

type RaidPartyScreenProps = {
  userId: string;
  groupId: string;
  onBack: () => void;
  onStartFocus: (target: GroupRaidTarget) => void;
};

export function RaidPartyScreen({ userId, groupId, onBack, onStartFocus }: RaidPartyScreenProps) {
  const [group, setGroup] = useState<RaidGroup | null>(null);
  const [members, setMembers] = useState<RaidGroupMember[]>([]);
  const [friends, setFriends] = useState<Friend[]>([]);
  const [activeRaid, setActiveRaid] = useState<GroupRaid | null>(null);
  const [loading, setLoading] = useState(true);
  const [working, setWorking] = useState(false);
  const [message, setMessage] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    const [groupResult, membersResult, raidResult, socialResult] = await Promise.all([
      loadRaidGroup(groupId),
      loadRaidGroupMembers(groupId),
      loadActiveGroupRaid(groupId),
      loadSocialSnapshot(userId)
    ]);
    setGroup(groupResult.data);
    setMembers(membersResult.data ?? []);
    setActiveRaid(raidResult.data);
    setFriends(socialResult.data?.friends ?? []);
    setMessage(groupResult.errorMessage ?? membersResult.errorMessage ?? raidResult.errorMessage ?? socialResult.errorMessage ?? "");
    setLoading(false);
  }, [groupId, userId]);

  useEffect(() => {
    void load();
  }, [load]);

  async function act(action: () => Promise<{ errorMessage: string | null }>, success: string, leaveAfter = false) {
    setWorking(true);
    const result = await action();
    setMessage(result.errorMessage ?? success);
    if (!result.errorMessage) {
      if (leaveAfter) onBack();
      else await load();
    }
    setWorking(false);
  }

  const isOwner = group?.owner_id === userId;
  const memberIds = new Set(members.map((member) => member.user_id));
  const inviteableFriends = friends.filter((friend) => !memberIds.has(friend.userId));

  if (loading && !group) {
    return <View style={styles.loading}><ActivityIndicator color={colors.teal} /><Text style={styles.meta}>Loading raid party...</Text></View>;
  }

  if (!group) {
    return <View style={styles.loading}><Text style={styles.error}>{message || "This party is unavailable."}</Text><PrimaryButton onPress={onBack} title="Back to Parties" /></View>;
  }

  return (
    <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      <View style={styles.header}>
        <AppLogo compact />
        <PrimaryButton onPress={onBack} title="Back" variant="secondary" />
      </View>

      <View style={styles.hero}>
        <Text style={styles.eyebrow}>{isOwner ? "Party Owner" : "Party Member"}</Text>
        <Text style={styles.title}>{group.name}</Text>
        <Text style={styles.subtitle}>{members.length} members · {activeRaid ? `${activeRaid.boss_name} active` : "Ready for a shared raid"}</Text>
      </View>

      {message ? <Text style={styles.message}>{message}</Text> : null}

      {activeRaid ? (
        <GroupRaidScreen groupName={group.name} initialRaid={activeRaid} onStartFocus={onStartFocus} />
      ) : (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>No Active Shared Raid</Text>
          <Text style={styles.meta}>Boss HP is calculated by the database as 600 + 300 for each additional party member.</Text>
          {isOwner ? (
            <PrimaryButton loading={working} onPress={() => void act(() => createGroupRaid(group.id), "Group raid started.")} title="Start Party Titan Raid" />
          ) : <Text style={styles.meta}>The party owner can start the next raid.</Text>}
        </View>
      )}

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Members</Text>
        {members.map((member) => (
          <View key={member.id} style={styles.memberRow}>
            <View style={styles.copy}>
              <Text style={styles.memberName}>{member.profile?.username ?? "StudyRaid user"}{member.user_id === userId ? " (You)" : ""}</Text>
              <Text style={styles.meta}>{member.role}</Text>
            </View>
            {isOwner && member.user_id !== userId ? (
              <View style={styles.actions}>
                <PrimaryButton disabled={working} onPress={() => void act(() => removeRaidGroupMember(group.id, member.user_id), "Member removed.")} title="Remove" variant="danger" />
              </View>
            ) : null}
          </View>
        ))}
      </View>

      {isOwner ? (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Invite Accepted Friends</Text>
          {inviteableFriends.length === 0 ? <Text style={styles.meta}>All accepted friends are already members or have not been added yet.</Text> : null}
          {inviteableFriends.map((friend) => (
            <View key={friend.userId} style={styles.memberRow}>
              <Text style={styles.memberName}>{friend.username}</Text>
              <PrimaryButton disabled={working} onPress={() => void act(() => inviteFriendToRaidGroup(group.id, friend.userId), "Party invitation sent.")} title="Invite" variant="secondary" />
            </View>
          ))}
        </View>
      ) : null}

      {isOwner ? (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Invite Code</Text>
          <Text selectable style={styles.code}>{group.invite_code_enabled ? group.invite_code : "Disabled"}</Text>
          <View style={styles.actions}>
            <PrimaryButton disabled={working} onPress={() => void act(() => setRaidGroupInviteCode(group.id, true), "A new invite code was generated.")} title="Regenerate" variant="secondary" />
            <PrimaryButton disabled={working || !group.invite_code_enabled} onPress={() => void act(() => setRaidGroupInviteCode(group.id, false), "Invite code disabled.")} title="Disable" variant="danger" />
          </View>
        </View>
      ) : null}

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Party Controls</Text>
        <Text style={styles.meta}>{isOwner ? "Leaving transfers ownership to the longest-standing member. If you are alone, the party is deleted." : "You can leave this party at any time."}</Text>
        <PrimaryButton
          disabled={working}
          onPress={() => Alert.alert("Leave party?", isOwner ? "Ownership will transfer automatically. If nobody else is here, the party will be deleted." : "You can rejoin later only through a new invitation or invite code.", [
            { text: "Stay", style: "cancel" },
            { text: "Leave", style: "destructive", onPress: () => void act(() => leaveRaidGroup(group.id), "You left the party.", true) }
          ])}
          title="Leave Party"
          variant="secondary"
        />
        {isOwner ? (
          <PrimaryButton
            disabled={working}
            onPress={() => Alert.alert("Delete party permanently?", "This removes the party, invitations, shared raids, contributions, and party leaderboard data for everyone. This cannot be undone.", [
              { text: "Keep Party", style: "cancel" },
              { text: "Delete", style: "destructive", onPress: () => void act(() => deleteRaidGroup(group.id), "Party deleted.", true) }
            ])}
            title="Delete Party"
            variant="danger"
          />
        ) : null}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { gap: 14, padding: 20, paddingBottom: 40 },
  loading: { alignItems: "center", flex: 1, gap: 12, justifyContent: "center", padding: 20 },
  header: { alignItems: "center", flexDirection: "row", justifyContent: "space-between" },
  hero: { backgroundColor: colors.surfaceSoft, borderColor: colors.gold, borderRadius: 8, borderWidth: 1, padding: 18 },
  eyebrow: { color: colors.gold, fontSize: 12, fontWeight: "900", textTransform: "uppercase" },
  title: { color: "#ffffff", fontSize: 26, fontWeight: "900", marginTop: 6 },
  subtitle: { color: "#e8e0d0", fontSize: 13, marginTop: 6 },
  card: { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: 8, borderWidth: 1, gap: 10, padding: 14 },
  cardTitle: { color: colors.text, fontSize: 18, fontWeight: "900" },
  memberRow: { alignItems: "center", borderTopColor: colors.border, borderTopWidth: 1, flexDirection: "row", gap: 10, paddingTop: 10 },
  copy: { flex: 1 },
  memberName: { color: colors.text, flex: 1, fontSize: 14, fontWeight: "800" },
  meta: { color: colors.textMuted, fontSize: 12, lineHeight: 18 },
  actions: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  code: { backgroundColor: colors.surfaceSoft, borderRadius: 8, color: colors.navy, fontSize: 24, fontWeight: "900", letterSpacing: 2, padding: 12, textAlign: "center" },
  message: { backgroundColor: colors.surfaceSoft, borderRadius: 8, color: colors.navy, fontSize: 13, padding: 10 },
  error: { color: colors.danger, fontSize: 13, textAlign: "center" }
});
