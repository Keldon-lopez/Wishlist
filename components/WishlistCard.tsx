import { Pressable, Text, View } from "react-native";

export interface WishlistCardProps {
  name: string;
  gameCount: number;
  isShared?: boolean;
  isOwner?: boolean;
  onPress: () => void;
  onDelete?: () => void;
}

export function WishlistCard({
  name,
  gameCount,
  isShared,
  isOwner,
  onPress,
  onDelete,
}: WishlistCardProps) {
  const countLabel = gameCount === 1 ? "1 game" : `${gameCount} games`;

  return (
    <View className="flex-row items-stretch overflow-hidden rounded-xl bg-surface-100 shadow-md shadow-black/10 dark:bg-surface-800 dark:shadow-black/40">
      <Pressable
        onPress={onPress}
        className="min-w-0 flex-1 flex-row items-center gap-3 px-4 py-4 active:opacity-90"
      >
        <View className="min-w-0 flex-1 justify-center gap-1">
          <View className="flex-row flex-wrap items-center gap-2">
            <Text
              className="text-lg font-semibold text-surface-900 dark:text-white"
              numberOfLines={2}
            >
              {name}
            </Text>
            {isShared ? (
              <Text
                className="text-base text-surface-500"
                accessibilityLabel="Shared"
              >
                👥
              </Text>
            ) : null}
          </View>
          <Text className="text-sm text-surface-500 dark:text-surface-400">
            {countLabel}
          </Text>
        </View>
        <Text className="text-xl text-surface-400 dark:text-surface-500">
          ›
        </Text>
      </Pressable>
      {isOwner && onDelete ? (
        <Pressable
          onPress={onDelete}
          className="justify-center px-4 active:opacity-80"
          accessibilityLabel="Delete wishlist"
        >
          <Text className="text-base font-bold text-danger">✕</Text>
        </Pressable>
      ) : null}
    </View>
  );
}
