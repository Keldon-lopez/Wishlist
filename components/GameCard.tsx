import { Image } from "expo-image";
import { Platform, Pressable, Text, View } from "react-native";
import { PriceDisplay } from "./PriceDisplay";
import { StoreBadge } from "./StoreBadge";

const COVER_BLURHASH = "LEHV6nWB2yk8pyo0adR*.7kCMdnj";

export interface GameCardProps {
  title: string;
  coverUrl: string;
  store?: "steam" | "epic";
  currentPrice?: number | null;
  originalPrice?: number | null;
  lowestPrice?: number | null;
  discountPercent?: number;
  onPress?: () => void;
  onRemove?: () => void;
  showRemoveButton?: boolean;
  priceThreshold?: number | null;
}

export function GameCard({
  title,
  coverUrl,
  store,
  currentPrice = null,
  originalPrice,
  lowestPrice,
  discountPercent,
  onPress,
  onRemove,
  showRemoveButton,
  priceThreshold,
}: GameCardProps) {
  const hasDiscount =
    discountPercent != null &&
    discountPercent > 0 &&
    originalPrice != null &&
    currentPrice != null &&
    originalPrice > currentPrice;

  const meetsThreshold =
    priceThreshold != null &&
    currentPrice != null &&
    currentPrice <= priceThreshold;

  const main = (
    <View className="min-w-0 flex-1 flex-row gap-3 p-3">
      <View className="overflow-hidden rounded-lg">
        <Image
          source={{ uri: coverUrl }}
          placeholder={{ blurhash: COVER_BLURHASH }}
          transition={200}
          contentFit="cover"
          className="h-[132px] w-[88px] bg-surface-300 dark:bg-surface-700"
        />
      </View>
      <View className="min-w-0 flex-1 justify-between">
        <View className="gap-2">
          <View className="flex-row flex-wrap items-start justify-between gap-2">
            <Text
              className="min-w-0 flex-1 text-base font-semibold text-surface-900 dark:text-white"
              numberOfLines={2}
            >
              {title}
            </Text>
            {store ? <StoreBadge store={store} size="sm" /> : null}
          </View>
          {hasDiscount ? (
            <View className="flex-row items-center gap-1">
              <Text className="text-sm text-success">↓</Text>
              <Text className="text-xs font-semibold text-success">
                {Math.round(discountPercent!)}% off
              </Text>
            </View>
          ) : null}
          {meetsThreshold ? (
            <Text className="text-xs font-medium text-success">
              At or below your target
            </Text>
          ) : null}
        </View>
        <View className="mt-2">
          <PriceDisplay
            currentPrice={currentPrice}
            originalPrice={originalPrice}
            lowestPrice={lowestPrice}
            discountPercent={discountPercent}
            size="sm"
          />
        </View>
      </View>
    </View>
  );

  const remove =
    showRemoveButton && Platform.OS === "web" && onRemove ? (
      <Pressable
        onPress={onRemove}
        className="absolute right-2 top-2 z-10 h-8 w-8 items-center justify-center rounded-full bg-danger shadow-md active:opacity-80"
        accessibilityLabel="Remove"
      >
        <Text className="text-sm font-bold text-white">✕</Text>
      </Pressable>
    ) : null;

  const inner = (
    <View className="relative">
      {onPress ? (
        <Pressable onPress={onPress} className="w-full active:opacity-95">
          {main}
        </Pressable>
      ) : (
        main
      )}
      {remove}
    </View>
  );

  return (
    <View className="overflow-hidden rounded-xl bg-surface-100 shadow-md shadow-black/10 dark:bg-surface-800 dark:shadow-black/40">
      {inner}
    </View>
  );
}
