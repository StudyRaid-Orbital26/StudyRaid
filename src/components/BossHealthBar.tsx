import { StyleSheet, Text, View } from "react-native";

import { colors } from "../theme/colors";

type BossHealthBarProps = {
  currentHp: number;
  maxHp: number;
};

export function BossHealthBar({ currentHp, maxHp }: BossHealthBarProps) {
  const hpPercent = maxHp > 0 ? Math.max(0, Math.min(100, (currentHp / maxHp) * 100)) : 0;

  return (
    <View>
      <View style={styles.labelRow}>
        <Text style={styles.label}>Boss HP</Text>
        <Text style={styles.value}>
          {currentHp}/{maxHp}
        </Text>
      </View>
      <View style={styles.track}>
        <View style={[styles.fill, { width: `${hpPercent}%` }]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  labelRow: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 7
  },
  label: {
    color: "#f8f3df",
    fontSize: 12,
    fontWeight: "800",
    textTransform: "uppercase"
  },
  value: {
    color: "#f8f3df",
    fontSize: 13,
    fontWeight: "900"
  },
  track: {
    backgroundColor: "#1f0f12",
    borderColor: "#d99b32",
    borderRadius: 8,
    borderWidth: 1,
    height: 18,
    overflow: "hidden"
  },
  fill: {
    backgroundColor: colors.danger,
    borderRightColor: "#fecaca",
    borderRightWidth: 2,
    height: "100%"
  }
});
