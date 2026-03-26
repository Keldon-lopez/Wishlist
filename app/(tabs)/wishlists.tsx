import { useCallback, useEffect, useMemo, useState } from "react";
import {
  View,
  Text,
  FlatList,
  Platform,
  Pressable,
  Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Swipeable } from "react-native-gesture-handler";

import { WishlistCard } from "@/components/WishlistCard";
import { EmptyState } from "@/components/EmptyState";
import { WishlistCardSkeleton } from "@/components/SkeletonLoader";
import { Input } from "@/components/Input";
import { Button } from "@/components/Button";
import { useWishlistStore } from "@/lib/stores/wishlistStore";
import { useAuthStore } from "@/lib/stores/authStore";
import { supabase } from "@/lib/supabase";
import type { Wishlist } from "@/lib/types";

export default function WishlistsTab() {
  const router = useRouter();
  const userId = useAuthStore((s) => s.session?.user?.id);

  const wishlists = useWishlistStore((s) => s.wishlists);
  const loading = useWishlistStore((s) => s.loading);
  const fetchWishlists = useWishlistStore((s) => s.fetchWishlists);
  const createWishlist = useWishlistStore((s) => s.createWishlist);
  const deleteWishlist = useWishlistStore((s) => s.deleteWishlist);

  const [counts, setCounts] = useState<Record<string, number>>({});
  const [showCreate, setShowCreate] = useState(false);
  const [newName, setNewName] = useState("");
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    void fetchWishlists();
  }, [fetchWishlists]);

  useEffect(() => {
    let cancelled = false;
    async function loadCounts() {
      if (wishlists.length === 0) {
        if (!cancelled) setCounts({});
        return;
      }
      const ids = wishlists.map((w) => w.id);
      const { data, error } = await supabase
        .from("wishlist_games")
        .select("wishlist_id")
        .in("wishlist_id", ids);
      if (error || cancelled) return;
      const next: Record<string, number> = {};
      for (const row of data ?? []) {
        const wid = (row as { wishlist_id: string }).wishlist_id;
        next[wid] = (next[wid] ?? 0) + 1;
      }
      if (!cancelled) setCounts(next);
    }
    void loadCounts();
    return () => {
      cancelled = true;
    };
  }, [wishlists]);

  const sorted = useMemo(
    () => [...wishlists].sort((a, b) => a.name.localeCompare(b.name)),
    [wishlists]
  );

  const confirmDelete = useCallback(
    (w: Wishlist) => {
      const go = () => void deleteWishlist(w.id);
      if (Platform.OS === "web") {
        if (
          typeof globalThis !== "undefined" &&
          typeof (globalThis as { confirm?: (m: string) => boolean }).confirm ===
            "function"
        ) {
          const ok = (globalThis as { confirm: (m: string) => boolean }).confirm(
            `Delete “${w.name}”?`
          );
          if (ok) go();
        } else {
          go();
        }
        return;
      }
      Alert.alert("Delete wishlist", `Delete “${w.name}”?`, [
        { text: "Cancel", style: "cancel" },
        { text: "Delete", style: "destructive", onPress: go },
      ]);
    },
    [deleteWishlist]
  );

  const handleCreate = async () => {
    const name = newName.trim();
    if (!name) return;
    setCreating(true);
    try {
      const res = await createWishlist(name);
      setNewName("");
      setShowCreate(false);
      if (res?.id) router.push(`/wishlist/${res.id}`);
    } finally {
      setCreating(false);
    }
  };

  const renderItem = useCallback(
    ({ item }: { item: Wishlist }) => {
      const isOwner = item.owner_id === userId;
      const isShared = isOwner === false;
      const count = counts[item.id] ?? 0;

      const card = (
        <WishlistCard
          name={item.name}
          gameCount={count}
          isShared={isShared}
          isOwner={isOwner}
          onPress={() => router.push(`/wishlist/${item.id}`)}
          onDelete={
            isOwner && Platform.OS === "web"
              ? () => {
                  confirmDelete(item);
                }
              : undefined
          }
        />
      );

      if (Platform.OS === "web" || !isOwner) {
        return <View className="mb-3">{card}</View>;
      }

      return (
        <View className="mb-3">
          <Swipeable
            renderRightActions={() => (
              <Pressable
                onPress={() => confirmDelete(item)}
                className="mb-3 ml-2 w-20 items-center justify-center rounded-xl bg-danger"
              >
                <Text className="font-bold text-white">Delete</Text>
              </Pressable>
            )}
          >
            {card}
          </Swipeable>
        </View>
      );
    },
    [confirmDelete, counts, router, userId]
  );

  return (
    <SafeAreaView className="flex-1 bg-surface-50 dark:bg-surface-950">
      <View className="flex-1 px-4 pt-2">
        <View className="mb-4 flex-row items-center justify-between gap-3">
          <Text className="flex-1 text-2xl font-bold text-surface-900 dark:text-white">
            My Wishlists
          </Text>
          <Pressable
            onPress={() => setShowCreate(true)}
            className="h-10 w-10 items-center justify-center rounded-full bg-primary-600 active:opacity-90"
            accessibilityLabel="Create wishlist"
          >
            <Text className="text-xl font-bold text-white">+</Text>
          </Pressable>
        </View>

        {showCreate ? (
          <View className="mb-4 gap-3 rounded-2xl border border-surface-200 bg-white p-4 dark:border-surface-700 dark:bg-surface-900">
            <Text className="text-lg font-semibold text-surface-900 dark:text-white">
              New wishlist
            </Text>
            <Input
              label="Name"
              placeholder="Backlog, Co-op picks…"
              value={newName}
              onChangeText={setNewName}
            />
            <View className="flex-row gap-2">
              <Button
                title="Cancel"
                variant="ghost"
                onPress={() => {
                  setShowCreate(false);
                  setNewName("");
                }}
              />
              <Button
                title="Create"
                onPress={() => void handleCreate()}
                loading={creating}
                disabled={!newName.trim()}
              />
            </View>
          </View>
        ) : null}

        {loading && wishlists.length === 0 ? (
          <View className="gap-3">
            <WishlistCardSkeleton />
            <WishlistCardSkeleton />
          </View>
        ) : null}

        {!loading && wishlists.length === 0 && !showCreate ? (
          <EmptyState
            icon="📋"
            title="No wishlists yet"
            description="Create a wishlist to save games and get price alerts."
            actionLabel="Create wishlist"
            onAction={() => setShowCreate(true)}
          />
        ) : null}

        {!loading && wishlists.length > 0 ? (
          <FlatList
            data={sorted}
            keyExtractor={(item) => item.id}
            renderItem={renderItem}
            showsVerticalScrollIndicator={false}
          />
        ) : null}
      </View>
    </SafeAreaView>
  );
}
