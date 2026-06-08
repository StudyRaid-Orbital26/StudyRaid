import { useEffect, useRef, useState } from "react";
import { AppState, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import { AppLogo } from "../components/AppLogo";
import { colors } from "../theme/colors";

type FocusScreenProps = {
  onStart: () => void;
  onStop: (startTime: Date, elapsedSeconds: number, interrupted: boolean) => void;
};

export function FocusScreen({
  onStart,
  onStop
}: FocusScreenProps) {
  const [isRunning, setIsRunning] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const startTimeRef = useRef<Date | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  function formatTime(seconds: number): string {
    const m = Math.floor(seconds / 60).toString().padStart(2, "0");
    const s = (seconds % 60).toString().padStart(2, "0");
    return `${m}:${s}`;
  }

  function startTimer() {
    startTimeRef.current = new Date();
    onStart();
    setIsRunning(true);
    intervalRef.current = setInterval(() => {
      setElapsedSeconds(prev => prev + 1);
    }, 1000);
  }

  async function stopTimer(interrupted: boolean) {
    if (!startTimeRef.current) return;

    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }

    setIsRunning(false);
    onStop(startTimeRef.current, elapsedSeconds, interrupted);
    startTimeRef.current = null;
    setElapsedSeconds(0);
  }

  useEffect(() => {
    const listener = AppState.addEventListener("change", (nextState) => {
      if (nextState === "background" && isRunning) {
        void stopTimer(true);
      }
    });
    return () => listener.remove();
  }, [isRunning, elapsedSeconds]);

  return (
    <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      <View style={styles.header}>
        <AppLogo compact />
      </View>

      <View style={styles.timerCard}>
        <Text style={styles.eyebrow}>Focus Session</Text>
        <Text style={styles.timerDisplay}>{formatTime(elapsedSeconds)}</Text>
      </View>

      <Pressable
        onPress={isRunning ? () => stopTimer(false) : startTimer}
        style={[styles.timerButton, isRunning ? styles.timerButtonStop : styles.timerButtonStart]}
      >
        <Text style={styles.timerButtonText}>{isRunning ? "Stop Session" : "Start Session"}</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 20,
    paddingBottom: 40
  },
  header: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 18
  },
  timerCard: {
    alignItems: "center",
    backgroundColor: colors.navy,
    borderRadius: 8,
    marginBottom: 20,
    padding: 32
  },
  eyebrow: {
    color: colors.gold,
    fontSize: 12,
    fontWeight: "800",
    letterSpacing: 1,
    marginBottom: 16,
    textTransform: "uppercase"
  },
  timerDisplay: {
    color: "#ffffff",
    fontSize: 72,
    fontWeight: "800",
    letterSpacing: 2,
    marginBottom: 16
  },
  timerStatus: {
    color: "#dbeafe",
    fontSize: 14,
    textAlign: "center"
  },
  timerButton: {
    alignItems: "center",
    borderRadius: 8,
    padding: 16
  },
  timerButtonStart: {
    backgroundColor: colors.teal
  },
  timerButtonStop: {
    backgroundColor: colors.danger
  },
  timerButtonText: {
    color: "#ffffff",
    fontSize: 16,
    fontWeight: "800"
  }
});