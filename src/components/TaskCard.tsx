import { useState } from "react";
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from "react-native";

import { colors } from "../theme/colors";
import type { RankedTask } from "../utils/taskRanking";
import { formatDeadline } from "../utils/taskRanking";
import { AppInput } from "./AppInput";
import { PrimaryButton } from "./PrimaryButton";

type TaskCardProps = {
  task: RankedTask;
  onComplete: (taskId: string) => void;
  onDelete: (taskId: string) => void;
  onReschedule: (taskId: string, deadlineDate: string, deadlineTime: string) => void;
  rank: number;
};

function formatDuration(minutes: number) {
  if (minutes < 60) {
    return `${minutes} min`;
  }

  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;

  return remainingMinutes === 0 ? `${hours} hr` : `${hours} hr ${remainingMinutes} min`;
}

function getDateInputValue(deadlineAt: string) {
  const deadline = new Date(deadlineAt);
  const year = deadline.getFullYear();
  const month = `${deadline.getMonth() + 1}`.padStart(2, "0");
  const day = `${deadline.getDate()}`.padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function getTimeInputValue(deadlineAt: string) {
  const deadline = new Date(deadlineAt);
  const hours = `${deadline.getHours()}`.padStart(2, "0");
  const minutes = `${deadline.getMinutes()}`.padStart(2, "0");

  return `${hours}:${minutes}`;
}

export function TaskCard({ task, onComplete, onDelete, onReschedule, rank }: TaskCardProps) {
  const { width } = useWindowDimensions();
  const isDesktop = width >= 900;
  const completed = task.status === "completed";
  const overdue = task.status === "overdue";
  const [rescheduling, setRescheduling] = useState(false);
  const [rescheduleDate, setRescheduleDate] = useState(getDateInputValue(task.deadline_at));
  const [rescheduleTime, setRescheduleTime] = useState(getTimeInputValue(task.deadline_at));

  function handleStartReschedule() {
    setRescheduleDate(getDateInputValue(task.deadline_at));
    setRescheduleTime(getTimeInputValue(task.deadline_at));
    setRescheduling(true);
  }

  return (
    <View style={[styles.card, isDesktop && styles.cardDesktop, overdue && styles.overdueCard, completed && styles.completedCard]}>
      <View style={styles.topRow}>
        <View style={styles.rankBadge}>
          <Text style={styles.rankText}>#{rank}</Text>
        </View>
        <View style={styles.titleBlock}>
          <Text style={styles.title}>{task.title}</Text>
          <Text style={styles.module}>{task.module_code}</Text>
        </View>
        <View style={[styles.statusPill, overdue && styles.overduePill, completed && styles.completedPill]}>
          <Text style={[styles.statusText, overdue && styles.overdueText]}>
            {task.status}
          </Text>
        </View>
      </View>

      <View style={[styles.detailGrid, isDesktop && styles.detailGridDesktop]}>
        <View style={[styles.detailItem, isDesktop && styles.detailItemDesktop]}>
          <Text style={styles.detailLabel}>Deadline</Text>
          <Text style={styles.detailValue}>{formatDeadline(task.deadline_at)}</Text>
        </View>
        <View style={[styles.detailItem, isDesktop && styles.detailItemDesktop]}>
          <Text style={styles.detailLabel}>Remaining</Text>
          <Text style={[styles.detailValue, overdue && styles.overdueText]}>{task.timeRemainingLabel}</Text>
        </View>
        <View style={[styles.detailItem, isDesktop && styles.detailItemDesktop]}>
          <Text style={styles.detailLabel}>Duration</Text>
          <Text style={styles.detailValue}>{formatDuration(task.estimated_minutes)}</Text>
        </View>
        <View style={[styles.detailItem, isDesktop && styles.detailItemDesktop]}>
          <Text style={styles.detailLabel}>Score</Text>
          <Text style={styles.detailValue}>{Math.round(task.recommendationScore)}</Text>
        </View>
      </View>

      <View style={styles.badgeRow}>
        <View style={[styles.badge, styles.priorityBadge]}>
          <Text style={styles.badgeText}>{task.priority}</Text>
        </View>
        {task.rescheduled_count > 0 ? (
          <View style={styles.badge}>
            <Text style={styles.badgeText}>Rescheduled {task.rescheduled_count}x</Text>
          </View>
        ) : null}
      </View>

      {task.recommendationReason ? (
        <Text style={styles.reason}>{task.recommendationReason}</Text>
      ) : null}

      {overdue && rescheduling ? (
        <View style={styles.reschedulePanel}>
          <Pressable onPress={() => setRescheduling(false)} style={styles.rescheduleBack}>
            <Text style={styles.rescheduleBackText}>← Back</Text>
          </Pressable>
          <Text style={styles.rescheduleTitle}>Choose New Deadline</Text>
          <View style={styles.rescheduleRow}>
            <AppInput
              autoCapitalize="none"
              containerStyle={styles.rescheduleField}
              label="Date"
              onChangeText={setRescheduleDate}
              placeholder="2026-06-20"
              value={rescheduleDate}
            />
            <AppInput
              autoCapitalize="none"
              containerStyle={styles.rescheduleField}
              label="Time"
              onChangeText={setRescheduleTime}
              placeholder="23:59"
              value={rescheduleTime}
            />
          </View>
          <PrimaryButton
            onPress={() => onReschedule(task.id, rescheduleDate, rescheduleTime)}
            style={styles.rescheduleSave}
            title="Save"
          />
        </View>
      ) : null}

      <View style={styles.actions}>
        {!completed ? (
          <PrimaryButton
            onPress={() => onComplete(task.id)}
            style={styles.actionButton}
            title="Complete"
            variant="secondary"
          />
        ) : null}

        {overdue && !rescheduling ? (
          <PrimaryButton
            onPress={handleStartReschedule}
            style={styles.actionButton}
            title="Reschedule"
            variant="secondary"
          />
        ) : null}

        <PrimaryButton
          onPress={() => onDelete(task.id)}
          style={styles.actionButton}
          title="Delete"
          variant="danger"
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 12,
    borderWidth: 1,
    gap: 12,
    padding: 14
  },
  cardDesktop: {
    paddingHorizontal: 18,
    paddingVertical: 16
  },
  overdueCard: {
    borderColor: colors.danger
  },
  completedCard: {
    opacity: 0.74
  },
  topRow: {
    alignItems: "flex-start",
    flexDirection: "row",
    gap: 10,
    justifyContent: "space-between"
  },
  titleBlock: {
    flex: 1
  },
  rankBadge: {
    alignItems: "center",
    backgroundColor: colors.teal,
    borderRadius: 8,
    justifyContent: "center",
    minWidth: 42,
    paddingHorizontal: 10,
    paddingVertical: 7
  },
  rankText: {
    color: "#ffffff",
    fontSize: 14,
    fontWeight: "900"
  },
  title: {
    color: colors.text,
    fontSize: 17,
    fontWeight: "800",
    lineHeight: 22
  },
  module: {
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: "800",
    marginTop: 4
  },
  statusPill: {
    backgroundColor: colors.surfaceSoft,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6
  },
  overduePill: {
    backgroundColor: colors.dangerSoft
  },
  completedPill: {
    backgroundColor: colors.successSoft
  },
  statusText: {
    color: colors.navy,
    fontSize: 12,
    fontWeight: "800",
    textTransform: "capitalize"
  },
  overdueText: {
    color: colors.danger
  },
  detailGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8
  },
  detailGridDesktop: {
    flexWrap: "nowrap"
  },
  detailItem: {
    backgroundColor: colors.surfaceSoft,
    borderColor: colors.border,
    borderRadius: 8,
    borderWidth: 1,
    flexBasis: "48%",
    flexGrow: 1,
    padding: 10
  },
  detailItemDesktop: {
    flexBasis: 0,
    minWidth: 0
  },
  detailLabel: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: "800",
    marginBottom: 4,
    textTransform: "uppercase"
  },
  detailValue: {
    color: colors.text,
    fontSize: 14,
    fontWeight: "700",
    lineHeight: 18
  },
  badgeRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8
  },
  badge: {
    backgroundColor: colors.surfaceSoft,
    borderColor: colors.border,
    borderRadius: 8,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 6
  },
  priorityBadge: {
    backgroundColor: colors.goldSoft,
    borderColor: colors.gold
  },
  badgeText: {
    color: colors.navy,
    fontSize: 12,
    fontWeight: "800",
    textTransform: "capitalize"
  },
  reason: {
    color: colors.textMuted,
    fontSize: 13,
    lineHeight: 18
  },
  reschedulePanel: {
    backgroundColor: colors.surfaceSoft,
    borderColor: colors.border,
    borderRadius: 8,
    borderWidth: 1,
    padding: 12
  },
  rescheduleTitle: {
    color: colors.navy,
    fontSize: 17,
    fontWeight: "800",
    marginBottom: 10,
    marginTop: 8
  },
  rescheduleRow: {
    flexDirection: "row",
    gap: 10
  },
  rescheduleField: {
    flex: 1
  },
  actions: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8
  },
  actionButton: {
    flexGrow: 1
  },
  rescheduleBack: {
    alignSelf: "flex-start",
    paddingBottom: 8
  },
  rescheduleBackText: {
    color: colors.teal,
    fontSize: 13,
    fontWeight: "800"
  },
  rescheduleSave: {
    alignSelf: "center",
    marginTop: 4,
    minWidth: 120
  }
});
