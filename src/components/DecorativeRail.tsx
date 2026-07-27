import { StyleSheet, View } from "react-native";

const brass = "#d99b32";
const stoneMid = "#334155";

export function DecorativeRail() {
  return (
    <View style={styles.rail}>
      <View style={[styles.block, styles.small]} />
      <View style={[styles.block, styles.medium]} />
      <View style={[styles.block, styles.wide]} />
      <View style={[styles.block, styles.medium]} />
      <View style={[styles.block, styles.small]} />
    </View>
  );
}

const styles = StyleSheet.create({
  rail: {
    flexDirection: "row",
    gap: 5,
    height: 10,
    marginVertical: 6
  },
  block: {
    backgroundColor: stoneMid,
    borderColor: brass,
    borderRadius: 2,
    borderWidth: 1
  },
  small: {
    width: 18
  },
  medium: {
    width: 44
  },
  wide: {
    flex: 1
  }
});
