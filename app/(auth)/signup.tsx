import { useMemo, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Pressable,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";

import { Input } from "@/components/Input";
import { Button } from "@/components/Button";
import { useAuthStore } from "@/lib/stores/authStore";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function SignupScreen() {
  const router = useRouter();
  const signUp = useAuthStore((s) => s.signUp);

  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fieldErrors = useMemo(() => {
    const e: Partial<Record<"username" | "email" | "password" | "confirm", string>> =
      {};
    if (username.trim().length > 0 && username.trim().length < 3) {
      e.username = "At least 3 characters";
    }
    if (email.trim().length > 0 && !EMAIL_RE.test(email.trim())) {
      e.email = "Enter a valid email";
    }
    if (password.length > 0 && password.length < 6) {
      e.password = "At least 6 characters";
    }
    if (confirm.length > 0 && password !== confirm) {
      e.confirm = "Passwords do not match";
    }
    return e;
  }, [username, email, password, confirm]);

  const canSubmit =
    username.trim().length >= 3 &&
    EMAIL_RE.test(email.trim()) &&
    password.length >= 6 &&
    password === confirm &&
    !loading;

  const handleSignup = async () => {
    setError(null);
    if (!canSubmit) return;
    setLoading(true);
    try {
      const { error: err } = await signUp(
        email.trim(),
        password,
        username.trim()
      );
      if (err) {
        setError(err);
        return;
      }
      router.replace("/(tabs)");
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-surface-950 dark:bg-surface-950">
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        className="flex-1"
      >
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerClassName="flex-grow px-6 py-8"
        >
          <View className="items-center gap-2 pb-6">
            <Text className="text-4xl">✨</Text>
            <Text className="text-center text-2xl font-bold text-white">
              Create account
            </Text>
            <Text className="text-center text-surface-400">
              Join to sync wishlists & alerts
            </Text>
          </View>

          <View className="gap-4">
            <Input
              label="Username"
              placeholder="player_one"
              value={username}
              onChangeText={setUsername}
              autoCapitalize="none"
              error={fieldErrors.username}
            />
            <Input
              label="Email"
              placeholder="you@example.com"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              error={fieldErrors.email}
            />
            <Input
              label="Password"
              placeholder="••••••••"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              error={fieldErrors.password}
            />
            <Input
              label="Confirm password"
              placeholder="••••••••"
              value={confirm}
              onChangeText={setConfirm}
              secureTextEntry
              error={fieldErrors.confirm}
            />

            {error ? (
              <Text className="rounded-xl bg-danger/15 px-3 py-2 text-sm text-danger">
                {error}
              </Text>
            ) : null}

            <Button
              title="Create Account"
              onPress={handleSignup}
              loading={loading}
              disabled={!canSubmit}
              fullWidth
              size="lg"
            />

            <View className="flex-row flex-wrap justify-center gap-1 pt-2">
              <Text className="text-surface-400">Already have an account?</Text>
              <Pressable onPress={() => router.push("/login")}>
                <Text className="font-semibold text-primary-400">Sign In</Text>
              </Pressable>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
