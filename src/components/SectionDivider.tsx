import { StyleSheet, Text, View } from "react-native";

const brass = "#d99b32";

export function SectionDivider() {
  return (
    <View style={styles.container}>
      <View style={styles.line} />
      <Text style={styles.ornament}>✦</Text>
      <View style={styles.line} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    flexDirection: "row",
    gap: 8,
    marginVertical: 10
  },
  line: {
    borderBottomColor: brass,
    borderBottomWidth: 1,
    flex: 1,
    opacity: 0.4
  },
  ornament: {
    color: brass,
    fontSize: 12,
    opacity: 0.8
  }
});
