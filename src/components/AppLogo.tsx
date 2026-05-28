import { Image, StyleSheet, Text, View } from "react-native";

import { colors } from "../theme/colors";

const studyRaidLogo = require("../../assets/studyraid-logo.png");
const studyRaidIcon = require("../../assets/studyraid-icon.png");

type AppLogoProps = {
  compact?: boolean;
};

export function AppLogo({ compact = false }: AppLogoProps) {
  return (
    <View style={compact ? styles.compactContainer : styles.container}>
      <Image
        accessibilityLabel="StudyRaid logo"
        resizeMode="contain"
        source={compact ? studyRaidIcon : studyRaidLogo}
        style={compact ? styles.compactLogo : styles.logo}
      />
      {compact ? (
        <View style={styles.textBlock}>
          <Text style={styles.compactTitle}>StudyRaid</Text>
          <Text style={styles.compactTagline}>Stay on track</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    gap: 8,
    marginBottom: 22
  },
  compactContainer: {
    alignItems: "center",
    flexDirection: "row",
    gap: 10
  },
  logo: {
    height: 176,
    width: 176
  },
  compactLogo: {
    height: 46,
    width: 46
  },
  textBlock: {
    alignItems: "flex-start"
  },
  compactTitle: {
    color: colors.navy,
    fontSize: 24,
    fontWeight: "800"
  },
  compactTagline: {
    color: colors.navyMuted,
    fontSize: 12,
    fontWeight: "700",
    marginTop: 1
  }
});
