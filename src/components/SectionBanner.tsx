import { StyleSheet, Text, View } from "react-native";

const stone = "#263241";
const stoneLight = "#64748b";
const brass = "#d99b32";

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
    backgroundColor: stone,
    borderColor: stoneLight,
    borderRadius: 8,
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
    color: stoneLight,
    fontSize: 12,
    marginTop: 2
  }
});
