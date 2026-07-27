import { StyleSheet, Text, View } from "react-native";

import { colors } from "../theme/colors";

const brass = colors.gold;

type SectionBannerProps = {
  title: string;
  subtitle?: string;
};

export function SectionBanner({ title, subtitle }: SectionBannerProps) {
  return (
    <View style={styles.slab}>
      <View style={styles.accent} />
      <View style={styles.center}>
        <Text style={styles.title}>{title}</Text>
        {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
      </View>
      <View style={styles.accent} />
    </View>
  );
}

const styles = StyleSheet.create({
  slab: {
    alignItems: "center",
    backgroundColor: colors.surfaceSoft,
    borderColor: colors.borderStrong,
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: "row",
    marginBottom: 10,
    paddingHorizontal: 12,
    paddingVertical: 10
  },
  accent: {
    backgroundColor: brass,
    borderRadius: 2,
    height: 32,
    opacity: 0.6,
    width: 3
  },
  center: {
    alignItems: "center",
    flex: 1
  },
  title: {
    color: "#f8f3df",
    fontSize: 16,
    fontWeight: "900",
    letterSpacing: 1,
    textTransform: "uppercase"
  },
  subtitle: {
    color: colors.textMuted,
    fontSize: 12,
    marginTop: 2
  }
});
