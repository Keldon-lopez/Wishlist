import { useCallback, useEffect } from "react";
import {
  View,
  Text,
  FlatList,
  Pressable,
  Platform,
  Alert,
} from "react-native";
import { Image } from "expo-image";
import { SafeAreaView } from "react-native-safe-area-context";

import { EmptyState } from "@/components/EmptyState";
import { StoreBadge } from "@/components/StoreBadge";
import { Button } from "@/components/Button";
import { PriceDisplay } from "@/components/PriceDisplay";
import { useNotificationStore } from "@/lib/stores/notificationStore";
import type { PriceAlert } from "@/lib/types";

function timeAgo(iso: string): string {
  const t = new Date(iso).getTime();
  const diff = Date.now() - t;
  const s = Math.floor(diff / 1000);
  if (s < 60) return "just now";
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  return `${d}d ago`;
}

function storeFromAlert(store: string | null): "steam" | "epic" | undefined {
  if (!store) return undefined;
  const x = store.toLowerCase();
  if (x.includes("steam")) return "steam";
  if (x.includes("epic")) return "epic";
  return undefined;
}

export default function NotificationsTab() {
  const alerts = useNotificationStore((s) => s.alerts);
  const loading = useNotificationStore((s) => s.loading);
  const fetchAlerts = useNotificationStore((s) => s.fetchAlerts);
  const markAsRead = useNotificationStore((s) => s.markAsRead);
  const markAllAsRead = useNotificationStore((s) => s.markAllAsRead);
  const clearAll = useNotificationStore((s) => s.clearAll);

  useEffect(() => {
    void fetchAlerts();
  }, [fetchAlerts]);

  const confirmClearAll = useCallback(() => {
    const go = () => void clearAll();
    if (Platform.OS === "web") {
      if (
        typeof globalThis !== "undefined" &&
        typeof (globalThis as { confirm?: (m: string) => boolean }).confirm ===
          "function"
      ) {
        const ok = (globalThis as { confirm: (m: string) => boolean }).confirm(
          "Clear all notifications?"
        );
        if (ok) go();
      } else {
        go();
      }
      return;
    }
    Alert.alert("Clear all", "Remove every notification?", [
      { text: "Cancel", style: "cancel" },
      { text: "Clear", style: "destructive", onPress: go },
    ]);
  }, [clearAll]);

  const renderItem = useCallback(
    ({ item }: { item: PriceAlert }) => {
      const store = storeFromAlert(item.store);
      return (
        <Pressable
          onPress={() => void markAsRead(item.id)}
          className={`mb-3 flex-row gap-3 overflow-hidden rounded-2xl border p-3 ${
            item.read
              ? "border-surface-200 bg-white dark:border-surface-700 dark:bg-surface-900"
              : "border-primary-500/40 bg-primary-500/5 dark:bg-surface-900"
          }`}
        >
          <Image
            source={{ uri: item.game_cover_url }}
            className="h-20 w-[53px] rounded-lg bg-surface-200 dark:bg-surface-700"
          />
          <View className="min-w-0 flex-1 gap-1">
            <View className="flex-row flex-wrap items-center gap-2">
              <Text
                className="flex-1 text-base font-semibold text-surface-900 dark:text-white"
                numberOfLines={2}
              >
                {item.game_title}
              </Text>
              {store ? <StoreBadge store={store} size="sm" /> : null}
            </View>
            <View className="flex-row flex-wrap items-end gap-3">
              <View>
                <Text className="text-xs text-surface-500 dark:text-surface-400">
                  Current
                </Text>
                <PriceDisplay currentPrice={item.current_price} size="sm" />
              </View>
              <View>
                <Text className="text-xs text-surface-500 dark:text-surface-400">
                  Target
                </Text>
                <PriceDisplay currentPrice={item.threshold_price} size="sm" />
              </View>
            </View>
            <Text className="text-xs text-surface-500 dark:text-surface-400">
              {timeAgo(item.created_at)}
            </Text>
          </View>
        </Pressable>
      );
    },
    [markAsRead]
  );

  return (
    <SafeAreaView className="flex-1 bg-surface-50 dark:bg-surface-950">
      <View className="flex-1 px-4 pt-2">
        <View className="mb-4 flex-row flex-wrap items-center justify-between gap-2">
          <Text className="text-2xl font-bold text-surface-900 dark:text-white">
            Notifications
          </Text>
          <View className="flex-row gap-2">
            <Button
              title="Mark all read"
              variant="secondary"
              size="sm"
              onPress={() => void markAllAsRead()}
              disabled={alerts.length === 0}
            />
            <Button
              title="Clear all"
              variant="danger"
              size="sm"
              onPress={confirmClearAll}
              disabled={alerts.length === 0}
            />
          </View>
        </View>

        {loading && alerts.length === 0 ? (
          <Text className="text-surface-500 dark:text-surface-400">Loading…</Text>
        ) : null}

        {!loading && alerts.length === 0 ? (
          <EmptyState
            icon="🔔"
            title="You’re all caught up"
            description="Price alerts for your wishlists will show up here."
          />
        ) : null}

        {alerts.length > 0 ? (
          <FlatList
            data={alerts}
            keyExtractor={(a) => a.id}
            renderItem={renderItem}
            showsVerticalScrollIndicator={false}
          />
        ) : null}
      </View>
    </SafeAreaView>
  );
}
