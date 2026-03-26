import { useEffect } from "react";
import { View, ActivityIndicator } from "react-native";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { useColorScheme } from "nativewind";
import "@/global.css";

import { useAuthStore } from "@/lib/stores/authStore";
import { useThemeStore } from "@/lib/stores/themeStore";

export default function RootLayout() {
  const initializeAuth = useAuthStore((s) => s.initialize);
  const authInitialized = useAuthStore((s) => s.initialized);

  const initializeTheme = useThemeStore((s) => s.initialize);
  const themeInitialized = useThemeStore((s) => s.initialized);
  const mode = useThemeStore((s) => s.mode);

  const { setColorScheme } = useColorScheme();

  useEffect(() => {
    void initializeAuth();
    void initializeTheme();
  }, [initializeAuth, initializeTheme]);

  useEffect(() => {
    setColorScheme(mode);
  }, [mode, setColorScheme]);

  const ready = authInitialized && themeInitialized;

  if (!ready) {
    return (
      <GestureHandlerRootView style={{ flex: 1 }}>
        <SafeAreaProvider>
          <View className="flex-1 items-center justify-center bg-surface-950">
            <ActivityIndicator size="large" color="#6366f1" />
          </View>
        </SafeAreaProvider>
      </GestureHandlerRootView>
    );
  }

  const bg = mode === "dark" ? "#020617" : "#f8fafc";

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <View className="flex-1 bg-surface-50 dark:bg-surface-950">
          <StatusBar style={mode === "dark" ? "light" : "dark"} />
          <Stack
            screenOptions={{
              headerShown: false,
              contentStyle: { backgroundColor: bg },
            }}
          >
            <Stack.Screen name="(auth)" />
            <Stack.Screen name="(tabs)" />
            <Stack.Screen
              name="game-detail"
              options={{
                presentation: "modal",
                headerShown: true,
                title: "Game",
              }}
            />
            <Stack.Screen
              name="wishlist/[id]"
              options={{
                headerShown: true,
                title: "Wishlist",
              }}
            />
            <Stack.Screen
              name="wishlist/share"
              options={{
                headerShown: true,
                title: "Share",
              }}
            />
          </Stack>
        </View>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
