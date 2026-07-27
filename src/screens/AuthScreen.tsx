import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import { AppInput } from "../components/AppInput";
import { AppLogo } from "../components/AppLogo";
import { PrimaryButton } from "../components/PrimaryButton";
import { colors } from "../theme/colors";

export type AuthMode = "login" | "register";

type AuthScreenProps = {
  mode: AuthMode;
  email: string;
  password: string;
  username: string;
  loading: boolean;
  message: string;
  onEmailChange: (value: string) => void;
  onPasswordChange: (value: string) => void;
  onUsernameChange: (value: string) => void;
  onSubmit: () => void;
  onModeChange: (mode: AuthMode) => void;
};

export function AuthScreen({
  mode,
  email,
  password,
  username,
  loading,
  message,
  onEmailChange,
  onPasswordChange,
  onUsernameChange,
  onSubmit,
  onModeChange
}: AuthScreenProps) {
  const isLogin = mode === "login";

  return (
    <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      <View style={styles.hero}>
        <AppLogo compact />
      </View>

      <View style={styles.card}>
        <Text style={styles.title}>{isLogin ? "Welcome back" : "Create your account"}</Text>
        <Text style={styles.description}>
          {isLogin
            ? "Log in to continue planning your academic tasks."
            : "Register to start saving your StudyRaid tasks securely."}
        </Text>

        <AppInput
          autoCapitalize="none"
          autoComplete="email"
          keyboardType="email-address"
          label="Email"
          onChangeText={onEmailChange}
          placeholder="student@example.com"
          value={email}
        />

        {!isLogin && (
          <AppInput
            autoCapitalize="none"
            label="Username"
            onChangeText={onUsernameChange}
            placeholder="JohnDoe"
            value={username}
          />
        )}

        <AppInput
          autoCapitalize="none"
          label="Password"
          onChangeText={onPasswordChange}
          placeholder="At least 6 characters"
          secureTextEntry
          value={password}
        />

        {message ? <Text style={styles.message}>{message}</Text> : null}

        <PrimaryButton
          loading={loading}
          onPress={onSubmit}
          title={isLogin ? "Log in" : "Register"}
        />

        <Pressable
          onPress={() => onModeChange(isLogin ? "register" : "login")}
          style={styles.switchButton}
        >
          <Text style={styles.switchText}>
            {isLogin ? "Need an account? Register" : "Already registered? Log in"}
          </Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    alignSelf: "center",
    flexGrow: 1,
    justifyContent: "center",
    maxWidth: 720,
    padding: 20,
    width: "100%"
  },
  hero: {
    alignItems: "center",
    paddingTop: 12
  },
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 12,
    borderWidth: 1,
    padding: 18
  },
  title: {
    color: colors.text,
    fontSize: 24,
    fontWeight: "800",
    marginBottom: 6
  },
  description: {
    color: colors.textMuted,
    fontSize: 15,
    lineHeight: 21,
    marginBottom: 18
  },
  message: {
    backgroundColor: colors.dangerSoft,
    borderColor: colors.danger,
    borderRadius: 8,
    borderWidth: 1,
    color: colors.danger,
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 14,
    padding: 10
  },
  switchButton: {
    alignItems: "center",
    marginTop: 15,
    paddingVertical: 4
  },
  switchText: {
    color: colors.tealDark,
    fontSize: 15,
    fontWeight: "800"
  }
});
