import { Text, TextInput, type TextInputProps, StyleSheet, View } from "react-native";

import { colors } from "../theme/colors";

type AppInputProps = TextInputProps & {
  label: string;
};

export function AppInput({ label, style, ...props }: AppInputProps) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        placeholderTextColor="#94a3b8"
        style={[styles.input, style]}
        {...props}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  field: {
    marginBottom: 14
  },
  label: {
    color: colors.navyMuted,
    fontSize: 13,
    fontWeight: "700",
    marginBottom: 7
  },
  input: {
    backgroundColor: "#f8fbfd",
    borderColor: colors.border,
    borderRadius: 8,
    borderWidth: 1,
    color: colors.text,
    fontSize: 16,
    minHeight: 46,
    paddingHorizontal: 13,
    paddingVertical: 10
  }
});
