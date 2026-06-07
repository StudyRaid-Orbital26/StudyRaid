import { useEffect, useRef, useState } from "react";
import { AppState, Pressable, Text, View } from "react-native";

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
    onStop(startTimeRef.current, elapsedSeconds, interrupted)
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
    <View>
      <Text>{formatTime(elapsedSeconds)}</Text>
      <Pressable onPress={isRunning ? () => stopTimer(false) : startTimer}>
        <Text>{isRunning ? "Stop" : "Start"}</Text>
      </Pressable>
    </View>
  );
}