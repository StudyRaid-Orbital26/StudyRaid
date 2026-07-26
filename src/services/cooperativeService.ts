import type { SupabaseClient } from "@supabase/supabase-js";
import type {
  Friend,
  FriendRequest,
  FriendsLeaderboardEntry,
  FriendsProgressLeaderboardEntry,
  Friendship,
  GroupContributionResult,
  GroupRaid,
  GroupRaidContribution,
  PublicProfile,
  RaidGroup,
  RaidGroupInvitation,
  RaidGroupMember,
  RaidGroupSummary,
  RaidLeaderboardEntry,
  SocialSnapshot
} from "../types/cooperative";
import { getLocalWeekStart } from "../utils/week";

declare const require: (path: string) => { supabase: SupabaseClient };
const { supabase } = require("../../lib/supabase");

type ServiceResult<T> = {
  data: T | null;
  errorMessage: string | null;
  retryable?: boolean;
};

type RpcResult<T> = {
  data: T | null;
  error: { message: string } | null;
};

export async function searchProfileByExactUsername(username: string): Promise<ServiceResult<PublicProfile>> {
  const normalized = username.trim();
  if (!normalized) return { data: null, errorMessage: "Enter an exact username." };

  const result = (await supabase.rpc("search_profile_by_exact_username", {
    search_username: normalized
  })) as RpcResult<PublicProfile[]>;

  return result.error
    ? failed(result.error.message)
    : { data: result.data?.[0] ?? null, errorMessage: result.data?.length ? null : "No user has that exact username." };
}

export async function loadSocialSnapshot(userId: string): Promise<ServiceResult<SocialSnapshot>> {
  const [requestsResult, friendshipsResult] = await Promise.all([
    supabase
      .from("friend_requests")
      .select("id, sender_id, receiver_id, status, created_at, responded_at, sender:profiles!friend_requests_sender_profile_fkey(id, username), receiver:profiles!friend_requests_receiver_profile_fkey(id, username)")
      .or(`sender_id.eq.${userId},receiver_id.eq.${userId}`)
      .eq("status", "pending")
      .order("created_at", { ascending: false }),
    supabase
      .from("friendships")
      .select("id, user_id_low, user_id_high, created_at, low_profile:profiles!friendships_low_profile_fkey(id, username), high_profile:profiles!friendships_high_profile_fkey(id, username)")
      .or(`user_id_low.eq.${userId},user_id_high.eq.${userId}`)
      .order("created_at", { ascending: false })
  ]);

  if (requestsResult.error || friendshipsResult.error) {
    return failed(requestsResult.error?.message ?? friendshipsResult.error?.message ?? "Social data could not be loaded.");
  }

  const requests = (requestsResult.data ?? []) as unknown as FriendRequest[];
  const friendships = (friendshipsResult.data ?? []) as unknown as Friendship[];
  const friends: Friend[] = friendships.map((friendship) => {
    const currentIsLow = friendship.user_id_low === userId;
    const profile = currentIsLow ? friendship.high_profile : friendship.low_profile;
    return {
      friendshipId: friendship.id,
      userId: currentIsLow ? friendship.user_id_high : friendship.user_id_low,
      username: profile?.username ?? "StudyRaid user",
      createdAt: friendship.created_at
    };
  });

  return {
    data: {
      incoming: requests.filter((request) => request.receiver_id === userId),
      outgoing: requests.filter((request) => request.sender_id === userId),
      friends
    },
    errorMessage: null
  };
}

export async function sendFriendRequest(targetUserId: string) {
  return runRpc<FriendRequest>("send_friend_request", { target_user_id: targetUserId });
}

export async function respondToFriendRequest(requestId: string, accept: boolean) {
  return runRpc<FriendRequest>("respond_to_friend_request", {
    request_id: requestId,
    accept_request: accept
  });
}

export async function cancelFriendRequest(requestId: string) {
  return runRpc<FriendRequest>("cancel_friend_request", { request_id: requestId });
}

export async function removeFriend(friendUserId: string) {
  return runRpc<null>("remove_friend", { friend_user_id: friendUserId });
}

export async function loadRaidGroups(userId: string): Promise<ServiceResult<RaidGroupSummary[]>> {
  const membershipResult = await supabase
    .from("raid_group_members")
    .select("raid_group_id, group:raid_groups(*)")
    .eq("user_id", userId)
    .order("joined_at", { ascending: false });

  if (membershipResult.error) return failed(membershipResult.error.message);

  const groups = (membershipResult.data ?? [])
    .map((row) => (row as unknown as { group: RaidGroup | null }).group)
    .filter((group): group is RaidGroup => Boolean(group));

  const summaries = await Promise.all(
    groups.map(async (group) => {
      const [membersResult, raidResult] = await Promise.all([
        supabase.from("raid_group_members").select("id", { count: "exact", head: true }).eq("raid_group_id", group.id),
        supabase.from("group_raids").select("*").eq("raid_group_id", group.id).eq("status", "active").maybeSingle()
      ]);
      return {
        ...group,
        memberCount: membersResult.count ?? 0,
        activeRaid: (raidResult.data as GroupRaid | null) ?? null
      };
    })
  );

  return { data: summaries, errorMessage: null };
}

export async function loadPendingRaidGroupInvitations(userId: string): Promise<ServiceResult<RaidGroupInvitation[]>> {
  const result = await supabase
    .from("raid_group_invitations")
    .select("id, raid_group_id, invited_user_id, invited_by, status, created_at, responded_at, group:raid_groups(*), inviter:profiles!raid_group_invitations_invited_by_profile_fkey(id, username)")
    .eq("invited_user_id", userId)
    .eq("status", "pending")
    .order("created_at", { ascending: false });
  return result.error
    ? failed(result.error.message)
    : { data: (result.data ?? []) as unknown as RaidGroupInvitation[], errorMessage: null };
}

export async function createRaidGroup(name: string) {
  return runRpc<RaidGroup>("create_raid_group", { group_name: name.trim() });
}

export async function joinRaidGroupByCode(code: string) {
  return runRpc<RaidGroup>("join_raid_group_by_code", { join_code: code.trim().toUpperCase() });
}

export async function respondToRaidGroupInvitation(invitationId: string, accept: boolean) {
  return runRpc<RaidGroupInvitation>("respond_to_raid_group_invitation", {
    invitation_id: invitationId,
    accept_invitation: accept
  });
}

export async function loadRaidGroupMembers(groupId: string): Promise<ServiceResult<RaidGroupMember[]>> {
  const result = await supabase
    .from("raid_group_members")
    .select("id, raid_group_id, user_id, role, joined_at, profile:profiles!raid_group_members_user_profile_fkey(id, username)")
    .eq("raid_group_id", groupId)
    .order("role", { ascending: true })
    .order("joined_at", { ascending: true });
  return result.error
    ? failed(result.error.message)
    : { data: (result.data ?? []) as unknown as RaidGroupMember[], errorMessage: null };
}

export async function loadRaidGroup(groupId: string): Promise<ServiceResult<RaidGroup>> {
  const result = await supabase.from("raid_groups").select("*").eq("id", groupId).single();
  return result.error ? failed(result.error.message) : { data: result.data as RaidGroup, errorMessage: null };
}

export async function loadActiveGroupRaid(groupId: string): Promise<ServiceResult<GroupRaid>> {
  const result = await supabase
    .from("group_raids")
    .select("*")
    .eq("raid_group_id", groupId)
    .eq("status", "active")
    .maybeSingle();
  return result.error ? failed(result.error.message) : { data: result.data as GroupRaid | null, errorMessage: null };
}

export async function loadGroupRaid(raidId: string): Promise<ServiceResult<GroupRaid>> {
  const result = await supabase.from("group_raids").select("*").eq("id", raidId).single();
  return result.error ? failed(result.error.message) : { data: result.data as GroupRaid, errorMessage: null };
}

export async function loadGroupRaidHistory(groupId: string): Promise<ServiceResult<GroupRaid[]>> {
  const result = await supabase
    .from("group_raids")
    .select("*")
    .eq("raid_group_id", groupId)
    .neq("status", "active")
    .order("created_at", { ascending: false })
    .limit(5);
  return result.error
    ? failed(result.error.message)
    : { data: (result.data ?? []) as GroupRaid[], errorMessage: null };
}

export async function inviteFriendToRaidGroup(groupId: string, userId: string) {
  return runRpc<RaidGroupInvitation>("invite_friend_to_raid_group", {
    target_group_id: groupId,
    target_user_id: userId
  });
}

export async function setRaidGroupInviteCode(groupId: string, enabled: boolean) {
  return runRpc<RaidGroup>("set_raid_group_invite_code", {
    target_group_id: groupId,
    enable_code: enabled
  });
}

export async function leaveRaidGroup(groupId: string) {
  return runRpc<null>("leave_raid_group", { target_group_id: groupId });
}

export async function removeRaidGroupMember(groupId: string, userId: string) {
  return runRpc<null>("remove_raid_group_member", {
    target_group_id: groupId,
    target_user_id: userId
  });
}

export async function transferRaidGroupOwnership(groupId: string, userId: string) {
  return runRpc<RaidGroup>("transfer_raid_group_ownership", {
    target_group_id: groupId,
    target_user_id: userId
  });
}

export async function deleteRaidGroup(groupId: string) {
  return runRpc<null>("delete_raid_group", { target_group_id: groupId });
}

export async function createGroupRaid(groupId: string, bossType = "party-titan") {
  return runRpc<GroupRaid>("create_group_raid", {
    target_group_id: groupId,
    requested_boss_type: bossType
  });
}

export async function contributeToGroupRaid(groupRaidId: string, focusSessionId: string) {
  return runRpc<GroupContributionResult>("contribute_to_group_raid", {
    target_group_raid_id: groupRaidId,
    target_focus_session_id: focusSessionId
  });
}

export async function loadGroupRaidContributions(raidId: string): Promise<ServiceResult<GroupRaidContribution[]>> {
  const result = await supabase
    .from("group_raid_contributions")
    .select("*, profile:profiles!group_raid_contributions_user_profile_fkey(id, username)")
    .eq("group_raid_id", raidId)
    .order("created_at", { ascending: false })
    .limit(20);
  return result.error
    ? failed(result.error.message)
    : { data: (result.data ?? []) as GroupRaidContribution[], errorMessage: null };
}

export async function loadCurrentRaidLeaderboard(raidId: string): Promise<ServiceResult<RaidLeaderboardEntry[]>> {
  const result = (await supabase.rpc("get_current_raid_leaderboard", {
    target_group_raid_id: raidId
  })) as RpcResult<RaidLeaderboardEntry[]>;
  return result.error ? failed(result.error.message) : { data: result.data ?? [], errorMessage: null };
}

export async function loadFriendsWeeklyLeaderboard(now = new Date()): Promise<ServiceResult<FriendsLeaderboardEntry[]>> {
  const result = (await supabase.rpc("get_friends_weekly_leaderboard", {
    week_start: getLocalWeekStart(now).toISOString()
  })) as RpcResult<FriendsLeaderboardEntry[]>;
  return result.error ? failed(result.error.message) : { data: result.data ?? [], errorMessage: null };
}

export async function loadFriendsProgressLeaderboard(): Promise<ServiceResult<FriendsProgressLeaderboardEntry[]>> {
  const result = (await supabase.rpc("get_friends_progress_leaderboard")) as RpcResult<FriendsProgressLeaderboardEntry[]>;
  return result.error ? failed(result.error.message) : { data: result.data ?? [], errorMessage: null };
}

async function runRpc<T>(functionName: string, args: Record<string, unknown>): Promise<ServiceResult<T>> {
  const result = (await supabase.rpc(functionName, args)) as RpcResult<T>;
  return result.error ? failed(result.error.message) : { data: result.data, errorMessage: null };
}

function failed<T>(message: string): ServiceResult<T> {
  console.warn("[StudyRaid cooperative]", message);
  const normalized = message.toLowerCase();
  if (normalized.includes("focus session") && normalized.includes("at least one minute")) {
    return {
      data: null,
      errorMessage: "Party damage requires at least one focused minute. The focus session remains saved, but it cannot contribute damage to the Party Raid.",
      retryable: false
    };
  }
  if (normalized.includes("schema cache") || normalized.includes("could not find the function")) {
    return { data: null, errorMessage: "Run the cooperative-raids Supabase migration, then try again.", retryable: true };
  }
  if (normalized.includes("row-level security") || normalized.includes("permission denied")) {
    return { data: null, errorMessage: "You do not have permission to perform that action.", retryable: false };
  }
  const permanent = [
    "no longer active",
    "no longer a member",
    "only a valid completed",
    "already contributed to another",
    "not found"
  ].some((marker) => normalized.includes(marker));
  if (message.length <= 180 && !normalized.includes("syntax") && !normalized.includes("relation")) {
    return { data: null, errorMessage: message, retryable: !permanent };
  }
  return { data: null, errorMessage: "The cooperative raid request could not be completed. Please try again.", retryable: true };
}
