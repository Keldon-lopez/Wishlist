import { useEffect } from "react";
import { Text, View } from "react-native";
import { Redirect, Tabs } from "expo-router";

import { Themes } from "@/constants/theme";
import { useAuthStore } from "@/lib/stores/authStore";
import { useNotificationStore } from "@/lib/stores/notificationStore";
import { useThemeStore } from "@/lib/stores/themeStore";
import { usePushNotifications } from "@/hooks/usePushNotifications";

export default function TabsLayout() {
  const session = useAuthStore((s) => s.session);
  const mode = useThemeStore((s) => s.mode);
  const fetchAlerts = useNotificationStore((s) => s.fetchAlerts);
  const unreadCount = useNotificationStore((s) => s.unreadCount);

  usePushNotifications();

  useEffect(() => {
    if (session) void fetchAlerts();
  }, [session, fetchAlerts]);

  if (!session) {
    return <Redirect href="/login" />;
  }

  const theme = Themes[mode];

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: theme.tabIconActive,
        tabBarInactiveTintColor: theme.tabIconInactive,
        tabBarStyle: {
          backgroundColor: theme.card,
          borderTopColor: theme.border,
        },
        tabBarLabelStyle: { fontSize: 11, fontWeight: "600" },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Search",
          tabBarIcon: ({ color }) => (
            <Text style={{ color, fontSize: 18 }}>🔍</Text>
          ),
        }}
      />
      <Tabs.Screen
        name="wishlists"
        options={{
          title: "Wishlists",
          tabBarIcon: ({ color }) => (
            <Text style={{ color, fontSize: 18 }}>☰</Text>
          ),
        }}
      />
      <Tabs.Screen
        name="notifications"
        options={{
          title: "Notifications",
          tabBarIcon: ({ color }) => (
            <View>
              <Text style={{ color, fontSize: 18 }}>🔔</Text>
              {unreadCount > 0 ? (
                <View className="absolute -right-1 -top-1 min-w-[16px] items-center rounded-full bg-danger px-1">
                  <Text className="text-[10px] font-bold text-white">
                    {unreadCount > 99 ? "99+" : unreadCount}
                  </Text>
                </View>
              ) : null}
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: "Profile",
          tabBarIcon: ({ color }) => (
            <Text style={{ color, fontSize: 18 }}>👤</Text>
          ),
        }}
      />
    </Tabs>
  );
}
