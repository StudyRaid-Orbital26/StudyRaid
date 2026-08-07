import { useState } from "react";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";
import DateTimePicker from "@react-native-community/datetimepicker";

import type { TaskFormValues, TaskPriority } from "../types/task";
import { colors } from "../theme/colors";
import { AppInput } from "./AppInput";
import { PrimaryButton } from "./PrimaryButton";

const priorities: TaskPriority[] = ["low", "medium", "high", "urgent"];

type TaskFormProps = {
  loading: boolean;
  message: string;
  values: TaskFormValues;
  onChange: (nextValues: TaskFormValues) => void;
  onSubmit: () => void;
};

export function TaskForm({ loading, message, values, onChange, onSubmit }: TaskFormProps) {
  const [activePicker, setActivePicker] = useState<"date" | null>(null);

  function updateField(field: keyof TaskFormValues, value: string) {
    onChange({
      ...values,
      [field]: value
    });
  }

  function handleDateChange(_: unknown, selected: Date | undefined) {
    if (Platform.OS === "android") setActivePicker(null);
    if (!selected) return;
    const yyyy = selected.getFullYear();
    const mm = String(selected.getMonth() + 1).padStart(2, "0");
    const dd = String(selected.getDate()).padStart(2, "0");
    updateField("deadlineDate", `${yyyy}-${mm}-${dd}`);
  }

  const parsedDate = values.deadlineDate
    ? new Date(`${values.deadlineDate}T12:00:00`)
    : new Date();


  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>Create Task</Text>
      <Text style={styles.cardDescription}>
        Plan schoolwork by module, deadline, duration, and priority.
      </Text>

      <AppInput
        label="Title"
        onChangeText={(value) => updateField("title", value)}
        onFocus={() => setActivePicker(null)}
        placeholder="Finish CS2030 Lab"
        value={values.title}
      />

      <AppInput
        autoCapitalize="characters"
        label="Module Code"
        onChangeText={(value) => updateField("moduleCode", value)}
        onFocus={() => setActivePicker(null)}
        placeholder="CS2030"
        value={values.moduleCode}
      />

      <View style={styles.dateRow}>
        <View style={styles.dateField}>
          <Text style={styles.dateLabel}>Deadline Date</Text>
          <Pressable onPress={() => setActivePicker("date")} style={styles.datePressable}>
            <Text style={values.deadlineDate ? styles.dateText : styles.datePlaceholder}>
              {values.deadlineDate || "Select date"}
            </Text>
          </Pressable>
        </View>
        <View style={styles.dateField}>
          <AppInput
            label="Time"
            onChangeText={(value) => updateField("deadlineTime", value)}
            onFocus={() => setActivePicker(null)}
            placeholder="23:59"
            value={values.deadlineTime}
          />
        </View>
      </View>

      {activePicker === "date" && (
        <DateTimePicker
          display="spinner"
          maximumDate={new Date(2030, 11, 31)}
          minimumDate={new Date()}
          mode="date"
          onChange={handleDateChange}
          themeVariant="dark"
          value={parsedDate}
        />
      )}


      <AppInput
        keyboardType="numeric"
        label="Estimated Duration"
        onChangeText={(value) => updateField("estimatedMinutes", value)}
        onFocus={() => setActivePicker(null)}
        placeholder="90 minutes"
        value={values.estimatedMinutes}
      />

      <Text style={styles.label}>Priority</Text>
      <View style={styles.segmentedControl}>
        {priorities.map((priority) => {
          const selected = values.priority === priority;

          return (
            <Pressable
              key={priority}
              onPress={() => updateField("priority", priority)}
              style={[styles.priorityOption, selected && styles.priorityOptionSelected]}
            >
              <Text style={[styles.priorityText, selected && styles.priorityTextSelected]}>
                {priority}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {message ? <Text style={styles.message}>{message}</Text> : null}

      <PrimaryButton
        loading={loading}
        onPress={onSubmit}
        title="Create Task"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 8,
    borderWidth: 1,
    marginBottom: 20,
    padding: 18
  },
  cardTitle: {
    color: colors.text,
    fontSize: 20,
    fontWeight: "800"
  },
  cardDescription: {
    color: colors.textMuted,
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 16,
    marginTop: 6
  },
  dateRow: {
    flexDirection: "row",
    gap: 10
  },
  dateField: {
    flex: 1,
    marginBottom: 14
  },
  dateLabel: {
    color: colors.navyMuted,
    fontSize: 15,
    fontWeight: "700",
    marginBottom: 7
  },
  datePressable: {
    backgroundColor: colors.surfaceSoft,
    borderColor: colors.border,
    borderRadius: 8,
    borderWidth: 1,
    minHeight: 46,
    justifyContent: "center",
    paddingHorizontal: 13,
    paddingVertical: 10
  },
  dateText: {
    color: colors.text,
    fontSize: 16
  },
  datePlaceholder: {
    color: "#7f8c9d",
    fontSize: 16
  },
  label: {
    color: colors.navyMuted,
    fontSize: 13,
    fontWeight: "700",
    marginBottom: 7
  },
  segmentedControl: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 14
  },
  priorityOption: {
    backgroundColor: colors.surfaceSoft,
    borderColor: colors.border,
    borderRadius: 8,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10
  },
  priorityOptionSelected: {
    backgroundColor: colors.teal,
    borderColor: colors.teal
  },
  priorityText: {
    color: colors.navy,
    fontSize: 13,
    fontWeight: "800",
    textTransform: "capitalize"
  },
  priorityTextSelected: {
    color: "#ffffff"
  },
  message: {
    backgroundColor: colors.surfaceSoft,
    borderColor: colors.border,
    borderRadius: 8,
    borderWidth: 1,
    color: colors.navy,
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 14,
    padding: 10
  }
});
