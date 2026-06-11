import { StyleSheet, Text, View } from "react-native";

import { colors } from "../theme/colors";

type AnalyticsSummaryCardProps = {
  label: string;
  value: string;
  helper?: string;
};

export function AnalyticsSummaryCard({ label, value, helper }: AnalyticsSummaryCardProps) {
  return (
    <View style={styles.card}>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.value}>{value}</Text>
      {helper ? <Text style={styles.helper}>{helper}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 8,
    borderWidth: 1,
    flexBasis: "48%",
    flexGrow: 1,
    padding: 14
  },
  label: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: "800",
    marginBottom: 8,
    textTransform: "uppercase"
  },
  value: {
    color: colors.text,
    fontSize: 24,
    fontWeight: "800"
  },
  helper: {
    color: colors.navyMuted,
    fontSize: 12,
    marginTop: 5
  }
});
