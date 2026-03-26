import { useCallback, useEffect, useLayoutEffect, useMemo, useState } from "react";
import {
  View,
  Text,
  FlatList,
  Platform,
  Pressable,
  Alert,
  TextInput,
} from "react-native";
import { Swipeable } from "react-native-gesture-handler";
import { Stack, useLocalSearchParams, useNavigation, useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";

import { GameCard } from "@/components/GameCard";
import { SortPicker } from "@/components/SortPicker";
import { EmptyState } from "@/components/EmptyState";
import { Button } from "@/components/Button";
import { useWishlistStore } from "@/lib/stores/wishlistStore";
import { useAuthStore } from "@/lib/stores/authStore";
import type { WishlistGame } from "@/lib/types";

function param(v: string | string[] | undefined): string {
  if (Array.isArray(v)) return v[0] ?? "";
  return v ?? "";
}

function gameTitle(w: WishlistGame): string {
  return w.game?.title ?? w.games?.title ?? w.title ?? "Game";
}

function gameCover(w: WishlistGame): string {
  return w.game?.cover_url ?? w.games?.cover_url ?? "";
}

function storeFromRow(w: WishlistGame): "steam" | "epic" | undefined {
  const g = w.game ?? w.games;
  if (!g) return undefined;
  if (g.steam_app_id) return "steam";
  if (g.epic_slug) return "epic";
  return undefined;
}

export default function WishlistDetailScreen() {
  const router = useRouter();
  const navigation = useNavigation();
  const { id: rawId } = useLocalSearchParams<{ id?: string }>();
  const id = param(rawId);

  const userId = useAuthStore((s) => s.session?.user?.id);

  const wishlists = useWishlistStore((s) => s.wishlists);
  const wishlistGames = useWishlistStore((s) => s.wishlistGames);
  const loading = useWishlistStore((s) => s.loading);
  const sortOption = useWishlistStore((s) => s.sortOption);
  const setSortOption = useWishlistStore((s) => s.setSortOption);
  const fetchWishlistGames = useWishlistStore((s) => s.fetchWishlistGames);
  const removeGameFromWishlist = useWishlistStore(
    (s) => s.removeGameFromWishlist
  );
  const renameWishlist = useWishlistStore((s) => s.renameWishlist);
  const setCurrentWishlist = useWishlistStore((s) => s.setCurrentWishlist);
  const subscribeToWishlist = useWishlistStore((s) => s.subscribeToWishlist);

  const [editing, setEditing] = useState(false);
  const [nameDraft, setNameDraft] = useState("");
  const [renaming, setRenaming] = useState(false);

  const wishlist = useMemo(
    () => wishlists.find((w) => w.id === id),
    [id, wishlists]
  );

  const isOwner = wishlist?.owner_id === userId;

  useEffect(() => {
    if (!id) return;
    void fetchWishlistGames(id);
    const unsub = subscribeToWishlist(id);
    return () => {
      unsub();
      setCurrentWishlist(null);
    };
  }, [id, fetchWishlistGames, setCurrentWishlist, subscribeToWishlist]);

  useEffect(() => {
    const w = wishlists.find((x) => x.id === id);
    setCurrentWishlist(w ?? null);
  }, [id, wishlists, setCurrentWishlist]);

  useLayoutEffect(() => {
    navigation.setOptions({
      title: wishlist?.name ?? "Wishlist",
    });
  }, [navigation, wishlist?.name]);

  useEffect(() => {
    if (wishlist?.name) setNameDraft(wishlist.name);
  }, [wishlist?.name]);

  const confirmRemove = useCallback(
    (gameId: string, label: string) => {
      const go = () => void removeGameFromWishlist(id, gameId);
      if (Platform.OS === "web") {
        if (
          typeof globalThis !== "undefined" &&
          typeof (globalThis as { confirm?: (m: string) => boolean }).confirm ===
            "function"
        ) {
          const ok = (globalThis as { confirm: (m: string) => boolean }).confirm(
            `Remove “${label}” from this wishlist?`
          );
          if (ok) go();
        } else {
          go();
        }
        return;
      }
      Alert.alert("Remove game", `Remove “${label}”?`, [
        { text: "Cancel", style: "cancel" },
        { text: "Remove", style: "destructive", onPress: go },
      ]);
    },
    [id, removeGameFromWishlist]
  );

  const handleRename = async () => {
    if (!wishlist) return;
    const next = nameDraft.trim();
    if (!next || next === wishlist.name) {
      setEditing(false);
      return;
    }
    setRenaming(true);
    try {
      await renameWishlist(wishlist.id, next);
      setEditing(false);
    } finally {
      setRenaming(false);
    }
  };

  const renderItem = useCallback(
    ({ item }: { item: WishlistGame }) => {
      const gid = item.game_id;
      const title = gameTitle(item);
      const cover = gameCover(item);
      const store = storeFromRow(item);

      const card = (
        <GameCard
          title={title}
          coverUrl={cover}
          store={store}
          currentPrice={item.current_price ?? null}
          lowestPrice={item.lowest_price ?? null}
          priceThreshold={item.price_threshold ?? null}
          onPress={() =>
            router.push({
              pathname: "/game-detail",
              params: {
                id: gid,
                title,
                cover_url: cover,
                steam_app_id: item.game?.steam_app_id ?? item.games?.steam_app_id ?? "",
                epic_slug: item.game?.epic_slug ?? item.games?.epic_slug ?? "",
                description:
                  item.game?.description ?? item.games?.description ?? "",
              },
            })
          }
          showRemoveButton={Platform.OS === "web"}
          onRemove={() => confirmRemove(gid, title)}
        />
      );

      if (Platform.OS === "web") {
        return <View className="mb-3">{card}</View>;
      }

      return (
        <View className="mb-3">
          <Swipeable
            renderRightActions={() => (
              <Pressable
                onPress={() => confirmRemove(gid, title)}
                className="mb-3 ml-2 w-20 items-center justify-center rounded-xl bg-danger"
              >
                <Text className="font-bold text-white">Remove</Text>
              </Pressable>
            )}
          >
            {card}
          </Swipeable>
        </View>
      );
    },
    [confirmRemove, router]
  );

  if (!id) {
    return (
      <SafeAreaView className="flex-1 bg-surface-50 dark:bg-surface-950">
        <Stack.Screen options={{ title: "Wishlist" }} />
        <View className="flex-1 items-center justify-center px-6">
          <Text className="text-surface-600 dark:text-surface-400">
            Invalid wishlist.
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-surface-50 dark:bg-surface-950">
      <Stack.Screen options={{ title: wishlist?.name ?? "Wishlist" }} />

      <View className="flex-1 px-4 pt-2">
        <View className="mb-4 flex-row flex-wrap items-center justify-between gap-2">
          <View className="min-w-0 flex-1 gap-1">
            {editing ? (
              <View className="gap-2">
                <TextInput
                  value={nameDraft}
                  onChangeText={setNameDraft}
                  className="rounded-xl border border-surface-300 bg-white px-3 py-2 text-lg font-semibold text-surface-900 dark:border-surface-600 dark:bg-surface-800 dark:text-white"
                />
                <View className="flex-row gap-2">
                  <Button
                    title="Cancel"
                    variant="ghost"
                    size="sm"
                    onPress={() => {
                      setEditing(false);
                      setNameDraft(wishlist?.name ?? "");
                    }}
                  />
                  <Button
                    title="Save"
                    size="sm"
                    loading={renaming}
                    onPress={() => void handleRename()}
                    disabled={!isOwner}
                  />
                </View>
              </View>
            ) : (
              <Text className="text-2xl font-bold text-surface-900 dark:text-white">
                {wishlist?.name ?? "Wishlist"}
              </Text>
            )}
          </View>
          <View className="flex-row gap-2">
            {isOwner ? (
              <Pressable
                onPress={() => setEditing((v) => !v)}
                className="rounded-full bg-surface-200 px-3 py-2 dark:bg-surface-800"
              >
                <Text className="text-sm font-semibold text-surface-900 dark:text-white">
                  {editing ? "Done" : "Edit"}
                </Text>
              </Pressable>
            ) : null}
            <Pressable
              onPress={() =>
                router.push({
                  pathname: "/wishlist/share",
                  params: { wishlistId: id },
                })
              }
              className="rounded-full bg-primary-600 px-3 py-2 active:opacity-90"
            >
              <Text className="text-sm font-semibold text-white">Share</Text>
            </Pressable>
          </View>
        </View>

        <View className="mb-3">
          <SortPicker value={sortOption} onChange={setSortOption} />
        </View>

        {loading && wishlistGames.length === 0 ? (
          <Text className="text-surface-500 dark:text-surface-400">Loading…</Text>
        ) : null}

        {!loading && wishlistGames.length === 0 ? (
          <EmptyState
            icon="🎯"
            title="This wishlist is empty"
            description="Add games from search to track prices and get alerts."
            actionLabel="Browse games"
            onAction={() => router.push("/(tabs)")}
          />
        ) : null}

        {wishlistGames.length > 0 ? (
          <FlatList
            data={wishlistGames}
            keyExtractor={(g) => `${g.wishlist_id}-${g.game_id}`}
            renderItem={renderItem}
            showsVerticalScrollIndicator={false}
          />
        ) : null}
      </View>

      {wishlistGames.length > 0 ? (
        <View className="border-t border-surface-200 bg-white px-4 py-3 dark:border-surface-800 dark:bg-surface-950">
          <Button
            title="Add games"
            onPress={() => router.push("/(tabs)")}
            fullWidth
          />
        </View>
      ) : null}
    </SafeAreaView>
  );
}
