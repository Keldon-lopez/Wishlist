import { useState } from "react";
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

export default function LoginScreen() {
  const router = useRouter();
  const signIn = useAuthStore((s) => s.signIn);
  const signInWithOAuth = useAuthStore((s) => s.signInWithOAuth);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [oauthLoading, setOauthLoading] = useState<"google" | "discord" | null>(
    null
  );
  const [error, setError] = useState<string | null>(null);

  const handleSignIn = async () => {
    setError(null);
    setLoading(true);
    try {
      const { error: err } = await signIn(email.trim(), password);
      if (err) {
        setError(err);
        return;
      }
      router.replace("/(tabs)");
    } finally {
      setLoading(false);
    }
  };

  const handleOAuth = async (provider: "google" | "discord") => {
    setError(null);
    setOauthLoading(provider);
    try {
      await signInWithOAuth(provider);
      router.replace("/(tabs)");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Sign in failed");
    } finally {
      setOauthLoading(null);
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
          contentContainerClassName="flex-grow justify-center px-6 py-10"
        >
          <View className="items-center gap-2 pb-8">
            <Text className="text-4xl">🎮</Text>
            <Text className="text-center text-3xl font-bold text-white">
              Wishlist
            </Text>
            <Text className="text-center text-base text-surface-400">
              Track prices across Steam & Epic
            </Text>
          </View>

          <View className="gap-4">
            <Input
              label="Email"
              placeholder="you@example.com"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
            />
            <Input
              label="Password"
              placeholder="••••••••"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
            />

            {error ? (
              <Text className="rounded-xl bg-danger/15 px-3 py-2 text-sm text-danger">
                {error}
              </Text>
            ) : null}

            <Button
              title="Sign In"
              onPress={handleSignIn}
              loading={loading}
              disabled={!email.trim() || !password}
              fullWidth
              size="lg"
            />

            <View className="flex-row flex-wrap justify-center gap-1">
              <Text className="text-surface-400">Don&apos;t have an account?</Text>
              <Pressable onPress={() => router.push("/signup")}>
                <Text className="font-semibold text-primary-400">Sign Up</Text>
              </Pressable>
            </View>

            <View className="my-4 flex-row items-center gap-3">
              <View className="h-px flex-1 bg-surface-700" />
              <Text className="text-sm text-surface-500">or continue with</Text>
              <View className="h-px flex-1 bg-surface-700" />
            </View>

            <View className="flex-row gap-3">
              <Pressable
                onPress={() => void handleOAuth("google")}
                disabled={oauthLoading !== null || loading}
                className="flex-1 flex-row items-center justify-center gap-2 rounded-xl bg-white py-3.5 active:opacity-90"
              >
                <Text className="text-lg font-bold text-[#4285F4]">G</Text>
                <Text className="font-semibold text-surface-900">Google</Text>
              </Pressable>
              <Pressable
                onPress={() => void handleOAuth("discord")}
                disabled={oauthLoading !== null || loading}
                className="flex-1 flex-row items-center justify-center gap-2 rounded-xl bg-[#5865F2] py-3.5 active:opacity-90"
              >
                <Text className="font-semibold text-white">Discord</Text>
              </Pressable>
            </View>
            {oauthLoading ? (
              <Text className="text-center text-sm text-surface-500">
                Opening {oauthLoading}…
              </Text>
            ) : null}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
