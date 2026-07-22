import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import { AppLogo } from "../components/AppLogo";
import { DungeonRaidEmblem } from "../components/DungeonRaidEmblem";
import { colors } from "../theme/colors";

type FocusHubScreenProps = {
  onChooseSolo: () => void;
  onChooseParty: () => void;
};

export function FocusHubScreen({ onChooseSolo, onChooseParty }: FocusHubScreenProps) {
  return (
    <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      <AppLogo compact />
      <View style={styles.hero}>
        <Text style={styles.eyebrow}>Focus</Text>
        <Text style={styles.title}>Choose your raid</Text>
        <Text style={styles.subtitle}>Study alone or combine your focused minutes with friends against one shared boss.</Text>
      </View>

      <View style={styles.choices}>
        <Pressable accessibilityLabel="Choose Solo Raid" accessibilityRole="button" onPress={onChooseSolo} style={({ pressed }) => [styles.choice, styles.soloChoice, pressed && styles.pressed]}>
          <DungeonRaidEmblem variant="solo" />
          <View style={styles.choiceCopy}>
            <Text style={styles.choiceEyebrow}>Solo Raid</Text>
            <Text style={styles.choiceTitle}>Start a personal focus run</Text>
            <Text style={styles.choiceBody}>Choose a task and timer. Your focus defeats a solo boss and earns XP.</Text>
          </View>
          <Text style={styles.arrow}>›</Text>
        </Pressable>

        <Pressable accessibilityLabel="Choose Party Raid" accessibilityRole="button" onPress={onChooseParty} style={({ pressed }) => [styles.choice, styles.partyChoice, pressed && styles.pressed]}>
          <DungeonRaidEmblem variant="party" />
          <View style={styles.choiceCopy}>
            <Text style={[styles.choiceEyebrow, styles.partyEyebrow]}>Party Raid</Text>
            <Text style={styles.choiceTitle}>Attack a shared boss together</Text>
            <Text style={styles.choiceBody}>Create or join a party, invite friends, and contribute damage from each ended focus attempt of at least one minute.</Text>
          </View>
          <Text style={styles.arrow}>›</Text>
        </Pressable>
      </View>

      <View style={styles.hint}>
        <Text style={styles.hintTitle}>How party damage works</Text>
        <Text style={styles.hintText}>Open an active party boss, tap Start Party Focus, then complete the timer or end after at least one minute. The saved session is applied once and boss HP syncs for every member.</Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { gap: 16, padding: 20, paddingBottom: 40 },
  hero: { backgroundColor: colors.navy, borderRadius: 12, padding: 20 },
  eyebrow: { color: colors.gold, fontSize: 12, fontWeight: "900", textTransform: "uppercase" },
  title: { color: "#ffffff", fontSize: 28, fontWeight: "900", marginTop: 7 },
  subtitle: { color: "#dbeafe", fontSize: 14, lineHeight: 21, marginTop: 8 },
  choices: { gap: 12 },
  choice: { alignItems: "center", backgroundColor: colors.surface, borderRadius: 12, borderWidth: 1, flexDirection: "row", gap: 14, minHeight: 138, padding: 16 },
  soloChoice: { borderColor: colors.teal },
  partyChoice: { borderColor: colors.gold },
  pressed: { opacity: 0.72, transform: [{ scale: 0.99 }] },
  choiceCopy: { flex: 1 },
  choiceEyebrow: { color: colors.tealDark, fontSize: 11, fontWeight: "900", textTransform: "uppercase" },
  partyEyebrow: { color: "#9a6700" },
  choiceTitle: { color: colors.text, fontSize: 18, fontWeight: "900", lineHeight: 23, marginTop: 4 },
  choiceBody: { color: colors.textMuted, fontSize: 13, lineHeight: 19, marginTop: 5 },
  arrow: { color: colors.navy, fontSize: 34, fontWeight: "500" },
  hint: { backgroundColor: colors.surfaceSoft, borderRadius: 10, padding: 14 },
  hintTitle: { color: colors.navy, fontSize: 14, fontWeight: "900" },
  hintText: { color: colors.navyMuted, fontSize: 12, lineHeight: 18, marginTop: 5 }
});
