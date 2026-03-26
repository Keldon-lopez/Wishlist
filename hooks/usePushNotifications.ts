import { useEffect, useRef } from "react";
import { Platform } from "react-native";
import * as Notifications from "expo-notifications";
import Constants from "expo-constants";
import { useNotificationStore } from "@/lib/stores/notificationStore";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

async function registerForPushNotifications(): Promise<string | null> {
  if (Platform.OS === "web") return null;

  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;

  if (existingStatus !== "granted") {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  if (finalStatus !== "granted") return null;

  const projectId = Constants.expoConfig?.extra?.eas?.projectId;
  const tokenData = await Notifications.getExpoPushTokenAsync({
    projectId: projectId ?? undefined,
  });

  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync("default", {
      name: "default",
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
    });
  }

  return tokenData.data;
}

export function usePushNotifications() {
  const registerPushToken = useNotificationStore((s) => s.registerPushToken);
  const fetchAlerts = useNotificationStore((s) => s.fetchAlerts);
  const notificationListener = useRef<Notifications.EventSubscription>(null);
  const responseListener = useRef<Notifications.EventSubscription>(null);

  useEffect(() => {
    registerForPushNotifications().then((token) => {
      if (token) void registerPushToken(token);
    });

    notificationListener.current =
      Notifications.addNotificationReceivedListener(() => {
        void fetchAlerts();
      });

    responseListener.current =
      Notifications.addNotificationResponseReceivedListener(() => {
        void fetchAlerts();
      });

    return () => {
      notificationListener.current?.remove();
      responseListener.current?.remove();
    };
  }, [fetchAlerts, registerPushToken]);
}
