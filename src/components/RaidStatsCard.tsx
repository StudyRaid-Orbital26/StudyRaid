import { StyleSheet, Text, View } from "react-native";

import { colors } from "../theme/colors";

type RaidStatsCardProps = {
  damageDealt: number;
  comboMultiplier: number;
  interruptions: number;
};

export function RaidStatsCard({ damageDealt, comboMultiplier, interruptions }: RaidStatsCardProps) {
  return (
    <View style={styles.statsRow}>
      <Stat label="Damage" value={`${damageDealt}`} />
      <Stat label="Combo" value={`x${comboMultiplier.toFixed(1)}`} />
      <Stat label="Interruptions" value={`${interruptions}`} />
    </View>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.statBox}>
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={styles.statValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  statsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10
  },
  statBox: {
    backgroundColor: "#111827",
    borderColor: "#475569",
    borderRadius: 8,
    borderWidth: 1,
    borderTopColor: "#d99b32",
    borderTopWidth: 3,
    flexBasis: "31%",
    flexGrow: 1,
    padding: 12
  },
  statLabel: {
    color: "#cbd5e1",
    fontSize: 11,
    fontWeight: "900",
    marginBottom: 6,
    textTransform: "uppercase"
  },
  statValue: {
    color: "#f8f3df",
    fontSize: 19,
    fontWeight: "900"
  }
});
