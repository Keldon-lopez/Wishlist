import { useCallback, useEffect, useMemo, useState } from "react";
import {
  View,
  Text,
  FlatList,
  Pressable,
  Platform,
  Alert,
} from "react-native";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";

import { Input } from "@/components/Input";
import { Button } from "@/components/Button";
import { useWishlistStore } from "@/lib/stores/wishlistStore";
import { useAuthStore } from "@/lib/stores/authStore";
import type { WishlistMember } from "@/lib/types";

function param(v: string | string[] | undefined): string {
  if (Array.isArray(v)) return v[0] ?? "";
  return v ?? "";
}

export default function WishlistShareScreen() {
  const router = useRouter();
  const raw = useLocalSearchParams<{ wishlistId?: string }>();
  const wishlistId = param(raw.wishlistId);

  const userId = useAuthStore((s) => s.session?.user?.id);

  const wishlists = useWishlistStore((s) => s.wishlists);
  const wishlistMembers = useWishlistStore((s) => s.wishlistMembers);
  const fetchWishlistMembers = useWishlistStore((s) => s.fetchWishlistMembers);
  const inviteMember = useWishlistStore((s) => s.inviteMember);
  const removeMember = useWishlistStore((s) => s.removeMember);

  const [invite, setInvite] = useState("");
  const [inviting, setInviting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const wishlist = useMemo(
    () => wishlists.find((w) => w.id === wishlistId),
    [wishlistId, wishlists]
  );

  const isOwner = wishlist?.owner_id === userId;

  useEffect(() => {
    if (!wishlistId) return;
    void fetchWishlistMembers(wishlistId);
  }, [fetchWishlistMembers, wishlistId]);

  const handleInvite = async () => {
    if (!wishlistId) return;
    setError(null);
    setInviting(true);
    try {
      const { error: err } = await inviteMember(wishlistId, invite);
      if (err) setError(err);
      else setInvite("");
    } finally {
      setInviting(false);
    }
  };

  const confirmRemove = useCallback(
    (member: WishlistMember) => {
      if (!wishlistId || !isOwner) return;
      if (member.user_id === userId) return;
      const label = member.users?.username ?? "Member";
      const go = () => void removeMember(wishlistId, member.user_id);
      if (Platform.OS === "web") {
        if (
          typeof globalThis !== "undefined" &&
          typeof (globalThis as { confirm?: (m: string) => boolean }).confirm ===
            "function"
        ) {
          const ok = (globalThis as { confirm: (m: string) => boolean }).confirm(
            `Remove ${label}?`
          );
          if (ok) go();
        } else {
          go();
        }
        return;
      }
      Alert.alert("Remove member", `Remove ${label}?`, [
        { text: "Cancel", style: "cancel" },
        { text: "Remove", style: "destructive", onPress: go },
      ]);
    },
    [isOwner, removeMember, userId, wishlistId]
  );

  if (!wishlistId) {
    return (
      <SafeAreaView className="flex-1 bg-surface-50 dark:bg-surface-950">
        <Stack.Screen options={{ title: "Share" }} />
        <View className="flex-1 items-center justify-center px-6">
          <Text className="text-surface-600 dark:text-surface-400">
            Missing wishlist.
          </Text>
          <Button title="Back" variant="ghost" onPress={() => router.back()} />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-surface-50 dark:bg-surface-950">
      <Stack.Screen options={{ title: wishlist?.name ?? "Share" }} />

      <View className="flex-1 px-4 pt-2">
        <Text className="mb-1 text-lg font-semibold text-surface-900 dark:text-white">
          Members
        </Text>
        <Text className="mb-4 text-sm text-surface-500 dark:text-surface-400">
          Invite collaborators by username or email.
        </Text>

        <View className="mb-6 gap-3 rounded-2xl border border-surface-200 bg-white p-4 dark:border-surface-700 dark:bg-surface-900">
          <Input
            label="Username or email"
            placeholder="friend@email.com"
            value={invite}
            onChangeText={setInvite}
            autoCapitalize="none"
            keyboardType="default"
          />
          {error ? <Text className="text-sm text-danger">{error}</Text> : null}
          <Button
            title="Invite"
            onPress={() => void handleInvite()}
            loading={inviting}
            disabled={!invite.trim()}
          />
        </View>

        <FlatList
          data={wishlistMembers}
          keyExtractor={(m) => `${m.wishlist_id}-${m.user_id}`}
          renderItem={({ item }) => {
            const name = item.users?.username ?? "User";
            const isSelf = item.user_id === userId;
            const canRemove =
              isOwner && !isSelf && item.user_id !== wishlist?.owner_id;
            return (
              <View className="mb-2 flex-row items-center justify-between rounded-xl border border-surface-200 bg-white px-4 py-3 dark:border-surface-700 dark:bg-surface-900">
                <View className="min-w-0 flex-1">
                  <Text className="text-base font-semibold text-surface-900 dark:text-white">
                    {name}
                  </Text>
                  <Text className="text-sm capitalize text-surface-500 dark:text-surface-400">
                    {item.role}
                    {item.user_id === wishlist?.owner_id ? " · Owner" : ""}
                  </Text>
                </View>
                {canRemove ? (
                  <Pressable
                    onPress={() => confirmRemove(item)}
                    className="rounded-lg bg-danger/15 px-3 py-2 active:opacity-80"
                  >
                    <Text className="text-sm font-semibold text-danger">
                      Remove
                    </Text>
                  </Pressable>
                ) : null}
              </View>
            );
          }}
          ListEmptyComponent={
            <Text className="text-surface-500 dark:text-surface-400">
              No members loaded yet.
            </Text>
          }
        />
      </View>
    </SafeAreaView>
  );
}
