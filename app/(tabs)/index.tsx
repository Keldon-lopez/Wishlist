import { useCallback, useEffect, useMemo, useState } from "react";
import {
  View,
  Text,
  FlatList,
  Platform,
  useWindowDimensions,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";

import { SearchBar } from "@/components/SearchBar";
import { GameCard } from "@/components/GameCard";
import { EmptyState } from "@/components/EmptyState";
import { GameCardSkeleton } from "@/components/SkeletonLoader";
import { useGameStore } from "@/lib/stores/gameStore";
import type { GameSearchResult } from "@/lib/types";

function storeFromGame(g: GameSearchResult): "steam" | "epic" {
  return g.store;
}

export default function SearchTab() {
  const router = useRouter();
  const { width } = useWindowDimensions();

  const search = useGameStore((s) => s.search);
  const searchResults = useGameStore((s) => s.searchResults);
  const searchQuery = useGameStore((s) => s.searchQuery);
  const searching = useGameStore((s) => s.searching);
  const clearSearch = useGameStore((s) => s.clearSearch);

  const [input, setInput] = useState("");

  useEffect(() => {
    const t = setTimeout(() => {
      void search(input);
    }, 300);
    return () => clearTimeout(t);
  }, [input, search]);

  const isWeb = Platform.OS === "web";
  const numColumns = isWeb && width >= 720 ? 2 : 1;

  const listData = useMemo(() => searchResults, [searchResults]);

  const onPressGame = useCallback(
    (game: GameSearchResult) => {
      router.push({
        pathname: "/game-detail",
        params: {
          id: game.id,
          title: game.title,
          cover_url: game.cover_url,
          steam_app_id: game.steam_app_id ?? "",
          epic_slug: game.epic_slug ?? "",
          description: game.description ?? "",
          store: game.store,
          store_id: game.store_id,
        },
      });
    },
    [router]
  );

  const showEmptyPrompt = input.trim().length === 0 && !searching;
  const showNoResults =
    input.trim().length > 0 && !searching && searchResults.length === 0;

  const renderItem = useCallback(
    ({ item }: { item: GameSearchResult }) => {
      const store = storeFromGame(item);
      return (
        <View className={numColumns > 1 ? "mb-3 flex-1 p-2" : "mb-3"}>
          <GameCard
            title={item.title}
            coverUrl={item.cover_url}
            store={store}
            currentPrice={item.price}
            originalPrice={item.original_price}
            discountPercent={item.discount_percent}
            onPress={() => onPressGame(item)}
          />
        </View>
      );
    },
    [numColumns, onPressGame]
  );

  return (
    <SafeAreaView className="flex-1 bg-surface-50 dark:bg-surface-950">
      <View className="flex-1 px-4 pt-2">
        <Text className="mb-3 text-2xl font-bold text-surface-900 dark:text-white">
          Search
        </Text>
        <SearchBar
          value={input}
          onChangeText={setInput}
          placeholder="Games on Steam & Epic…"
          onClear={() => clearSearch()}
        />

        {showEmptyPrompt ? (
          <EmptyState
            icon="🔎"
            title="Find your next game"
            description="Search for games across Steam and Epic Games Store. We’ll show the best matches and prices."
          />
        ) : null}

        {searching ? (
          <View className="mt-4 gap-3">
            <GameCardSkeleton />
            <GameCardSkeleton />
            <GameCardSkeleton />
          </View>
        ) : null}

        {showNoResults ? (
          <EmptyState
            icon="🕹️"
            title="No results"
            description={`Nothing matched “${searchQuery.trim()}”. Try another title or keyword.`}
          />
        ) : null}

        {!showEmptyPrompt && !searching && !showNoResults ? (
          <FlatList
            className="mt-4"
            data={listData}
            keyExtractor={(item) => item.id}
            numColumns={numColumns}
            key={numColumns}
            columnWrapperStyle={
              numColumns > 1
                ? { gap: 0, justifyContent: "space-between" }
                : undefined
            }
            renderItem={renderItem}
            showsVerticalScrollIndicator={false}
          />
        ) : null}
      </View>
    </SafeAreaView>
  );
}
