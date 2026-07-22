import { Pressable, StyleSheet, Text, View } from "react-native";

import { colors } from "../theme/colors";
import type { StudyOracleReport } from "../types/studyOracle";

type StudyOraclePreviewProps = {
  report: StudyOracleReport | null;
  loading: boolean;
  errorMessage: string;
  onOpenAnalytics: () => void;
};

export function StudyOraclePreview({
  report,
  loading,
  errorMessage,
  onOpenAnalytics
}: StudyOraclePreviewProps) {
  const insight = report?.status === "ready" ? report.insights[0] : null;
  const body = insight?.evidence[0] ?? insight?.message ?? report?.collectingMessage ?? errorMessage;

  if (!body && !loading) return null;

  return (
    <View style={styles.card}>
      <Text style={styles.eyebrow}>STUDY ORACLE</Text>
      {insight ? <Text style={styles.title}>{insight.title}</Text> : null}
      <Text style={styles.body}>
        {body || "Reviewing your recent study history for reliable patterns..."}
      </Text>
      {report?.status === "ready" ? (
        <Pressable accessibilityRole="button" onPress={onOpenAnalytics} style={styles.linkButton}>
          <Text style={styles.linkText}>View full analysis</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.goldSoft,
    borderColor: colors.gold,
    borderRadius: 8,
    borderWidth: 1,
    marginBottom: 16,
    padding: 15
  },
  eyebrow: {
    color: colors.tealDark,
    fontSize: 11,
    fontWeight: "900",
    letterSpacing: 1.1,
    marginBottom: 7
  },
  title: {
    color: colors.navy,
    fontSize: 17,
    fontWeight: "800",
    lineHeight: 22,
    marginBottom: 5
  },
  body: {
    color: colors.navyMuted,
    fontSize: 14,
    lineHeight: 20
  },
  linkButton: {
    alignSelf: "flex-start",
    marginTop: 10,
    paddingVertical: 3
  },
  linkText: {
    color: colors.tealDark,
    fontSize: 13,
    fontWeight: "800"
  }
});
