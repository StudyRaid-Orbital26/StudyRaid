import type { UserProgress } from "./raid";

export type PublicProfile = {
  user_id: string;
  username: string;
};

export type FriendRequestStatus = "pending" | "accepted" | "rejected" | "cancelled";

export type FriendRequest = {
  id: string;
  sender_id: string;
  receiver_id: string;
  status: FriendRequestStatus;
  created_at: string;
  responded_at: string | null;
  sender?: { id: string; username: string } | null;
  receiver?: { id: string; username: string } | null;
};

export type Friendship = {
  id: string;
  user_id_low: string;
  user_id_high: string;
  created_at: string;
  low_profile?: { id: string; username: string } | null;
  high_profile?: { id: string; username: string } | null;
};

export type Friend = {
  friendshipId: string;
  userId: string;
  username: string;
  createdAt: string;
};

export type SocialSnapshot = {
  incoming: FriendRequest[];
  outgoing: FriendRequest[];
  friends: Friend[];
};

export type RaidGroup = {
  id: string;
  name: string;
  owner_id: string;
  invite_code: string | null;
  invite_code_enabled: boolean;
  created_at: string;
  archived_at: string | null;
};

export type RaidGroupRole = "owner" | "member";

export type RaidGroupMember = {
  id: string;
  raid_group_id: string;
  user_id: string;
  role: RaidGroupRole;
  joined_at: string;
  profile?: { id: string; username: string } | null;
};

export type RaidGroupInvitation = {
  id: string;
  raid_group_id: string;
  invited_user_id: string;
  invited_by: string;
  status: FriendRequestStatus;
  created_at: string;
  responded_at: string | null;
  group?: RaidGroup | null;
  inviter?: { id: string; username: string } | null;
};

export type GroupRaidStatus = "active" | "completed" | "cancelled";

export type GroupRaid = {
  id: string;
  raid_group_id: string;
  boss_type: string;
  boss_name: string;
  max_hp: number;
  current_hp: number;
  status: GroupRaidStatus;
  version: number;
  created_by: string;
  reward_metadata: { party_completion_xp?: number };
  created_at: string;
  completed_at: string | null;
  reward_processed_at: string | null;
};

export type GroupRaidContribution = {
  id: string;
  group_raid_id: string;
  raid_group_id: string;
  user_id: string;
  focus_session_id: string;
  focused_minutes: number;
  damage_dealt: number;
  created_at: string;
  profile?: { id: string; username: string } | null;
};

export type GroupContributionResult = {
  raid: GroupRaid;
  contribution: GroupRaidContribution;
  completed_by_this_contribution: boolean;
  already_contributed: boolean;
  progress: UserProgress | null;
};

export type RaidLeaderboardEntry = {
  rank: number;
  user_id: string;
  username: string;
  total_damage: number;
  focused_minutes: number;
  completed_sessions: number;
  is_current_user: boolean;
};

export type FriendsLeaderboardEntry = {
  rank: number;
  user_id: string;
  username: string;
  focused_minutes: number;
  completed_sessions: number;
  xp_earned: number;
  is_current_user: boolean;
};

export type FriendsProgressLeaderboardEntry = {
  rank: number;
  user_id: string;
  username: string;
  level: number;
  total_xp: number;
  current_streak: number;
  is_current_user: boolean;
};

export type RaidGroupSummary = RaidGroup & {
  memberCount: number;
  activeRaid: GroupRaid | null;
};

export type GroupRaidTarget = {
  userId?: string;
  groupId: string;
  groupName: string;
  groupRaidId: string;
  bossName: string;
  bossCurrentHp?: number;
  bossMaxHp?: number;
};

export type PendingGroupContribution = GroupRaidTarget & {
  focusSessionId: string;
};

export type RealtimeConnectionStatus = "connecting" | "connected" | "reconnecting" | "offline";
