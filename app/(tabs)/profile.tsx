import { useCallback, useEffect, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  Switch,
  Pressable,
  TextInput,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Image } from "expo-image";

import { Button } from "@/components/Button";
import { useAuthStore } from "@/lib/stores/authStore";
import { useThemeStore } from "@/lib/stores/themeStore";

export default function ProfileTab() {
  const user = useAuthStore((s) => s.user);
  const session = useAuthStore((s) => s.session);
  const signOut = useAuthStore((s) => s.signOut);
  const updateProfile = useAuthStore((s) => s.updateProfile);

  const mode = useThemeStore((s) => s.mode);
  const setMode = useThemeStore((s) => s.setMode);

  const [editing, setEditing] = useState(false);
  const [username, setUsername] = useState(user?.username ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setUsername(user?.username ?? "");
  }, [user?.username]);

  const email =
    user?.email ?? session?.user?.email ?? "";

  const initial = (user?.username ?? "?").slice(0, 1).toUpperCase();

  const handleSaveProfile = useCallback(async () => {
    setError(null);
    const next = username.trim();
    if (!next || next === user?.username) {
      setEditing(false);
      return;
    }
    setSaving(true);
    try {
      const { error: err } = await updateProfile({ username: next });
      if (err) setError(err);
      else setEditing(false);
    } finally {
      setSaving(false);
    }
  }, [updateProfile, user?.username, username]);

  return (
    <SafeAreaView className="flex-1 bg-surface-50 dark:bg-surface-950">
      <ScrollView className="flex-1 px-4 pt-2">
        <Text className="mb-6 text-2xl font-bold text-surface-900 dark:text-white">
          Profile
        </Text>

        <View className="items-center gap-3 rounded-3xl border border-surface-200 bg-white p-6 dark:border-surface-700 dark:bg-surface-900">
          {user?.avatar_url ? (
            <Image
              source={{ uri: user.avatar_url }}
              className="h-24 w-24 rounded-full bg-surface-200"
            />
          ) : (
            <View className="h-24 w-24 items-center justify-center rounded-full bg-primary-600">
              <Text className="text-4xl font-bold text-white">{initial}</Text>
            </View>
          )}
          <View className="items-center gap-1">
            <Text className="text-xl font-bold text-surface-900 dark:text-white">
              {user?.username ?? "Player"}
            </Text>
            <Text className="text-sm text-surface-500 dark:text-surface-400">
              {email || "—"}
            </Text>
          </View>
        </View>

        <View className="mt-6 gap-4 rounded-3xl border border-surface-200 bg-white p-5 dark:border-surface-700 dark:bg-surface-900">
          <Text className="text-lg font-semibold text-surface-900 dark:text-white">
            Appearance
          </Text>
          <View className="flex-row items-center justify-between gap-4">
            <View className="flex-1">
              <Text className="text-base font-medium text-surface-900 dark:text-white">
                Dark mode
              </Text>
              <Text className="text-sm text-surface-500 dark:text-surface-400">
                Off for light, on for dark
              </Text>
            </View>
            <Switch
              value={mode === "dark"}
              onValueChange={(v) => setMode(v ? "dark" : "light")}
            />
          </View>
        </View>

        <View className="mt-6 gap-4 rounded-3xl border border-surface-200 bg-white p-5 dark:border-surface-700 dark:bg-surface-900">
          <View className="flex-row items-center justify-between">
            <Text className="text-lg font-semibold text-surface-900 dark:text-white">
              Edit profile
            </Text>
            {!editing ? (
              <Pressable onPress={() => setEditing(true)}>
                <Text className="font-semibold text-primary-600 dark:text-primary-400">
                  Edit
                </Text>
              </Pressable>
            ) : null}
          </View>

          {editing ? (
            <View className="gap-3">
              <Text className="text-sm font-medium text-surface-700 dark:text-surface-300">
                Username
              </Text>
              <TextInput
                value={username}
                onChangeText={setUsername}
                autoCapitalize="none"
                className="rounded-xl border border-surface-300 bg-surface-100 px-4 py-3 text-base text-surface-900 dark:border-surface-600 dark:bg-surface-800 dark:text-white"
              />
              {error ? (
                <Text className="text-sm text-danger">{error}</Text>
              ) : null}
              <View className="flex-row gap-2">
                <Button
                  title="Cancel"
                  variant="ghost"
                  onPress={() => {
                    setEditing(false);
                    setUsername(user?.username ?? "");
                    setError(null);
                  }}
                />
                <Button
                  title="Save"
                  onPress={() => void handleSaveProfile()}
                  loading={saving}
                  disabled={!username.trim()}
                />
              </View>
            </View>
          ) : (
            <Text className="text-surface-600 dark:text-surface-400">
              Tap Edit to change your display name.
            </Text>
          )}
        </View>

        <View className="mt-8 pb-10">
          <Button
            title="Sign out"
            variant="danger"
            fullWidth
            onPress={() => void signOut()}
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
