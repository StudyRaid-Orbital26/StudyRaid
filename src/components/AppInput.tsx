import { Text, TextInput, type TextInputProps, type ViewStyle, StyleSheet, View } from "react-native";

import { colors } from "../theme/colors";

type AppInputProps = TextInputProps & {
  containerStyle?: ViewStyle;
  label: string;
};

export function AppInput({ containerStyle, label, style, ...props }: AppInputProps) {
  return (
    <View style={[styles.field, containerStyle]}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        placeholderTextColor="#7f8c9d"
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
    fontSize: 15,
    fontWeight: "700",
    marginBottom: 7
  },
  input: {
    backgroundColor: colors.surfaceSoft,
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
