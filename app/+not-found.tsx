import { View, Text } from "react-native";
import { Stack, useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";

import { Button } from "@/components/Button";

export default function NotFoundScreen() {
  const router = useRouter();

  return (
    <SafeAreaView className="flex-1 bg-surface-50 dark:bg-surface-950">
      <Stack.Screen options={{ title: "Not found" }} />
      <View className="flex-1 items-center justify-center gap-6 px-6">
        <Text className="text-7xl">404</Text>
        <Text className="text-center text-2xl font-bold text-surface-900 dark:text-white">
          Page not found
        </Text>
        <Text className="text-center text-base text-surface-600 dark:text-surface-400">
          That screen doesn’t exist or was moved.
        </Text>
        <Button
          title="Go Home"
          fullWidth
          onPress={() => router.replace("/(tabs)")}
        />
      </View>
    </SafeAreaView>
  );
}
