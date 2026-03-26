import { useCallback, useEffect, useMemo, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  Modal,
  FlatList,
  Pressable,
  TextInput,
  Platform,
  useWindowDimensions,
} from "react-native";
import { Image } from "expo-image";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";

import { Button } from "@/components/Button";
import { StoreBadge } from "@/components/StoreBadge";
import { PriceDisplay } from "@/components/PriceDisplay";
import { DetailSkeleton } from "@/components/SkeletonLoader";
import { Input } from "@/components/Input";
import { useGameStore } from "@/lib/stores/gameStore";
import { useWishlistStore } from "@/lib/stores/wishlistStore";
import type { GameSearchResult, Wishlist } from "@/lib/types";

function param(v: string | string[] | undefined): string {
  if (Array.isArray(v)) return v[0] ?? "";
  return v ?? "";
}

function storeFromGame(g: GameSearchResult): "steam" | "epic" {
  return g.store;
}

export default function GameDetailModal() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    id?: string;
    title?: string;
    cover_url?: string;
    steam_app_id?: string;
    epic_slug?: string;
    description?: string;
    store?: string;
    store_id?: string;
  }>();

  const selectGame = useGameStore((s) => s.selectGame);
  const fetchGameDetails = useGameStore((s) => s.fetchGameDetails);
  const clearSelection = useGameStore((s) => s.clearSelection);
  const gameDetails = useGameStore((s) => s.gameDetails);
  const detailsLoading = useGameStore((s) => s.detailsLoading);
  const selectedGame = useGameStore((s) => s.selectedGame);

  const wishlists = useWishlistStore((s) => s.wishlists);
  const fetchWishlists = useWishlistStore((s) => s.fetchWishlists);
  const addGameToWishlist = useWishlistStore((s) => s.addGameToWishlist);

  const [pickerOpen, setPickerOpen] = useState(false);
  const [threshold, setThreshold] = useState("");
  const [adding, setAdding] = useState(false);
  const [addError, setAddError] = useState<string | null>(null);
  const [lightboxUri, setLightboxUri] = useState<string | null>(null);
  const { width: windowWidth } = useWindowDimensions();
  const isWideScreen = windowWidth >= 768;

  const game: GameSearchResult | null = useMemo(() => {
    const id = param(params.id);
    if (!id) return null;
    const storeVal = param(params.store);
    const store = (storeVal === "epic" ? "epic" : "steam") as "steam" | "epic";
    return {
      id,
      title: param(params.title) || "Game",
      cover_url: param(params.cover_url),
      steam_app_id: param(params.steam_app_id) || null,
      epic_slug: param(params.epic_slug) || null,
      description: param(params.description) || null,
      store,
      store_id: param(params.store_id) || id,
      price: null,
      original_price: null,
      discount_percent: 0,
    };
  }, [params]);

  useEffect(() => {
    if (!game) return;
    selectGame(game);
    void fetchGameDetails(game);
    return () => {
      clearSelection();
    };
  }, [game?.id, clearSelection, fetchGameDetails, selectGame]);

  useEffect(() => {
    if (pickerOpen) void fetchWishlists();
  }, [pickerOpen, fetchWishlists]);

  const displayGame = selectedGame ?? game;
  const title = displayGame?.title ?? "Game";
  const cover = displayGame?.cover_url ?? "";
  const store = displayGame ? storeFromGame(displayGame) : undefined;

  const description =
    gameDetails?.description?.trim() ||
    displayGame?.description?.trim() ||
    "No description available.";

  const screenshots = gameDetails?.screenshots ?? [];

  const handlePickWishlist = useCallback(
    async (w: Wishlist) => {
      if (!displayGame) return;
      setAddError(null);
      const t = threshold.trim();
      const thresholdNum =
        t.length > 0 ? Number.parseFloat(t.replace(",", ".")) : undefined;
      if (t.length > 0 && !Number.isFinite(thresholdNum)) {
        setAddError("Enter a valid price threshold");
        return;
      }
      setAdding(true);
      try {
        await addGameToWishlist(
          w.id,
          {
            id: displayGame.id,
            title: displayGame.title,
            cover_url: displayGame.cover_url,
            steam_app_id: displayGame.steam_app_id,
            epic_slug: displayGame.epic_slug,
            description: displayGame.description ?? undefined,
          },
          thresholdNum
        );
        setPickerOpen(false);
        setThreshold("");
        router.push(`/wishlist/${w.id}`);
      } finally {
        setAdding(false);
      }
    },
    [addGameToWishlist, displayGame, router, threshold]
  );

  if (!game) {
    return (
      <SafeAreaView className="flex-1 bg-surface-50 dark:bg-surface-950">
        <Stack.Screen options={{ title: "Game" }} />
        <View className="flex-1 items-center justify-center px-6">
          <Text className="text-center text-surface-600 dark:text-surface-400">
            Missing game data.
          </Text>
          <Button title="Close" variant="ghost" onPress={() => router.back()} />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-surface-50 dark:bg-surface-950">
      <Stack.Screen options={{ title }} />

      <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
        {detailsLoading && !gameDetails ? (
          <DetailSkeleton />
        ) : (
          <>
            {isWideScreen ? (
              <View className="w-full">
                <Image
                  source={{ uri: cover }}
                  className="h-80 w-full bg-surface-200 dark:bg-surface-800"
                  contentFit="cover"
                />
              </View>
            ) : (
              <View className="items-center px-4 pt-2">
                <Image
                  source={{ uri: cover }}
                  className="aspect-[2/3] w-full max-w-[240px] rounded-2xl bg-surface-200 dark:bg-surface-800"
                  contentFit="cover"
                />
              </View>
            )}

            <View className="gap-3 px-4 pb-4 pt-4">
              <View className="flex-row flex-wrap items-start justify-between gap-3">
                <Text className="min-w-0 flex-1 text-2xl font-bold text-surface-900 dark:text-white">
                  {title}
                </Text>
                {store ? <StoreBadge store={store} size="md" /> : null}
              </View>

              <PriceDisplay
                currentPrice={gameDetails?.currentPrice ?? null}
                lowestPrice={gameDetails?.lowestPrice ?? null}
                size="lg"
              />

              <Text className="text-base leading-relaxed text-surface-700 dark:text-surface-300">
                {description}
              </Text>

              {screenshots.length > 0 ? (
                <View className="gap-2">
                  <Text className="text-lg font-semibold text-surface-900 dark:text-white">
                    Screenshots
                  </Text>
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    {...(Platform.OS === "web"
                      ? {
                          style: {
                            overflowX: "auto" as const,
                            scrollbarWidth: "none" as const,
                            msOverflowStyle: "none" as const,
                          },
                        }
                      : {})}
                  >
                    <View className="flex-row gap-3 pb-2">
                      {screenshots.map((uri) => (
                        <Pressable
                          key={uri}
                          onPress={() => setLightboxUri(uri)}
                          className="active:opacity-80"
                        >
                          <Image
                            source={{ uri }}
                            className="h-36 w-64 rounded-xl bg-surface-200 dark:bg-surface-800"
                            contentFit="cover"
                          />
                        </Pressable>
                      ))}
                    </View>
                  </ScrollView>
                </View>
              ) : null}
            </View>
          </>
        )}
      </ScrollView>

      <View
        className={`border-t border-surface-200 bg-white px-4 py-3 dark:border-surface-800 dark:bg-surface-950 ${
          Platform.OS === "ios" ? "pb-6" : "pb-4"
        }`}
      >
        <Button
          title="Add to wishlist"
          onPress={() => setPickerOpen(true)}
          fullWidth
          size="lg"
        />
      </View>

      <Modal
        visible={!!lightboxUri}
        animationType="fade"
        transparent
        onRequestClose={() => setLightboxUri(null)}
      >
        <Pressable
          className="flex-1 items-center justify-center bg-black/90 p-4"
          onPress={() => setLightboxUri(null)}
        >
          {lightboxUri ? (
            <Image
              source={{ uri: lightboxUri }}
              className="aspect-video w-full max-w-3xl rounded-lg"
              contentFit="contain"
            />
          ) : null}
        </Pressable>
      </Modal>

      <Modal
        visible={pickerOpen}
        animationType="slide"
        transparent
        onRequestClose={() => setPickerOpen(false)}
      >
        <Pressable
          className="flex-1 justify-end bg-black/50"
          onPress={() => setPickerOpen(false)}
        >
          <Pressable
            onPress={(e) => e.stopPropagation()}
            className="max-h-[80%] rounded-t-3xl bg-white px-4 pb-8 pt-4 dark:bg-surface-900"
          >
            <View className="mb-4 h-1 w-12 self-center rounded-full bg-surface-300 dark:bg-surface-600" />
            <Text className="mb-3 text-lg font-bold text-surface-900 dark:text-white">
              Choose a wishlist
            </Text>
            <Input
              label="Price alert (optional)"
              placeholder="e.g. 19.99"
              value={threshold}
              onChangeText={setThreshold}
              keyboardType="numeric"
            />
            {addError ? (
              <Text className="mb-2 text-sm text-danger">{addError}</Text>
            ) : null}
            <FlatList
              data={wishlists}
              keyExtractor={(w) => w.id}
              renderItem={({ item }) => (
                <Pressable
                  onPress={() => void handlePickWishlist(item)}
                  disabled={adding}
                  className="mb-2 rounded-xl border border-surface-200 bg-surface-50 px-4 py-3 active:opacity-90 dark:border-surface-700 dark:bg-surface-800"
                >
                  <Text className="text-base font-semibold text-surface-900 dark:text-white">
                    {item.name}
                  </Text>
                </Pressable>
              )}
              ListEmptyComponent={
                <Text className="py-4 text-surface-500 dark:text-surface-400">
                  No wishlists yet. Create one from the Wishlists tab.
                </Text>
              }
            />
            <Button
              title="Cancel"
              variant="ghost"
              onPress={() => setPickerOpen(false)}
              fullWidth
            />
          </Pressable>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}
