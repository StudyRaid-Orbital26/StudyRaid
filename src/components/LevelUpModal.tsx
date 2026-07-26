import { Modal, Pressable, StyleSheet, Text, View } from "react-native";

import { colors } from "../theme/colors";

type LevelUpModalProps = {
  visible: boolean;
  level: number;
  newAchievement: string | null;
  onDismiss: () => void;
};

export function LevelUpModal({ visible, level, newAchievement, onDismiss }: LevelUpModalProps) {
  return (
    <Modal animationType="fade" transparent visible={visible} onRequestClose={onDismiss}>
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <Text style={styles.eyebrow}>✦ Level Up ✦</Text>
          <Text style={styles.level}>Level {level}</Text>

          {newAchievement ? (
            <View style={styles.achievementBanner}>
              <Text style={styles.achievementLabel}>Achievement Unlocked</Text>
              <Text style={styles.achievementTitle}>{newAchievement}</Text>
            </View>
          ) : null}

          <Pressable onPress={onDismiss} style={styles.button}>
            <Text style={styles.buttonText}>✕</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const brass = "#d99b32";

const styles = StyleSheet.create({
  backdrop: {
    alignItems: "center",
    backgroundColor: "rgba(0, 0, 0, 0.75)",
    flex: 1,
    justifyContent: "center",
    padding: 30
  },
  card: {
    alignItems: "center",
    backgroundColor: "#1a1f2e",
    borderColor: brass,
    borderRadius: 12,
    borderWidth: 2,
    gap: 12,
    paddingBottom: 14,
    paddingHorizontal: 28,
    paddingTop: 28,
    width: "100%"
  },
  eyebrow: {
    color: brass,
    fontSize: 13,
    fontWeight: "900",
    letterSpacing: 2,
    textTransform: "uppercase"
  },
  level: {
    color: "#ffffff",
    fontSize: 48,
    fontWeight: "900"
  },
  achievementBanner: {
    alignItems: "center",
    backgroundColor: "rgba(212, 168, 83, 0.15)",
    borderColor: brass,
    borderRadius: 8,
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 10,
    width: "100%"
  },
  achievementLabel: {
    color: brass,
    fontSize: 11,
    fontWeight: "900",
    letterSpacing: 1,
    textTransform: "uppercase"
  },
  achievementTitle: {
    color: "#ffffff",
    fontSize: 18,
    fontWeight: "900",
    marginTop: 4,
    textAlign: "center"
  },
  button: {
    alignItems: "center",
    borderColor: "#6b7280",
    borderRadius: 16,
    borderWidth: 1,
    height: 32,
    justifyContent: "center",
    marginTop: 4,
    width: 32
  },
  buttonText: {
    color: "#6b7280",
    fontSize: 13,
    fontWeight: "700"
  }
});
