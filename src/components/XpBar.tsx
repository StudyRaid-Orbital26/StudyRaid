import { StyleSheet, Text, View } from "react-native";

import { colors } from "../theme/colors";
import { getAchievementTitle } from "../utils/achievements";

type XpBarProps = {
  level: number;
  totalXp: number;
  showNumbers?: boolean;
  dark?: boolean;
};

const XP_PER_LEVEL = 100;

export function XpBar({ level, totalXp, showNumbers = false, dark = false }: XpBarProps) {
  const xpIntoLevel = totalXp % XP_PER_LEVEL;
  const fillRatio = xpIntoLevel / XP_PER_LEVEL;
  const achievementTitle = getAchievementTitle(level);

  return (
    <View style={styles.container}>
      <Text style={[styles.achievementTitle, dark && styles.achievementTitleDark]}>
        {achievementTitle}
      </Text>
      <View style={styles.labelRow}>
        <Text style={[styles.levelLabel, dark && styles.levelLabelDark]}>Level {level}</Text>
        {showNumbers ? (
          <Text style={[styles.xpLabel, dark && styles.xpLabelDark]}>{xpIntoLevel} / {XP_PER_LEVEL} XP</Text>
        ) : null}
      </View>
      <View style={[styles.track, dark && styles.trackDark]}>
        <View style={[styles.fill, { width: `${fillRatio * 100}%` }]} />
      </View>
      {showNumbers ? (
        <Text style={[styles.totalXpLabel, dark && styles.totalXpLabelDark]}>{totalXp} total XP</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginTop: 10
  },
  achievementTitle: {
    color: colors.gold,
    fontSize: 12,
    fontWeight: "800",
    letterSpacing: 0.5,
    marginBottom: 6,
    textTransform: "uppercase"
  },
  achievementTitleDark: {
    color: colors.gold
  },
  labelRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 5
  },
  levelLabel: {
    color: colors.teal,
    fontSize: 13,
    fontWeight: "800"
  },
  xpLabel: {
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: "700"
  },
  track: {
    backgroundColor: colors.border,
    borderRadius: 4,
    height: 8,
    overflow: "hidden"
  },
  fill: {
    backgroundColor: colors.teal,
    borderRadius: 4,
    height: "100%"
  },
  totalXpLabel: {
    color: colors.textMuted,
    fontSize: 12,
    marginTop: 5
  },
  levelLabelDark: {
    color: colors.gold
  },
  xpLabelDark: {
    color: "#e8e0d0"
  },
  trackDark: {
    backgroundColor: "rgba(255,255,255,0.2)"
  },
  totalXpLabelDark: {
    color: "#e8e0d0"
  }
});
