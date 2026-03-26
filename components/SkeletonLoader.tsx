import { View } from "react-native";

export function GameCardSkeleton() {
  return (
    <View className="flex-row gap-3 overflow-hidden rounded-xl bg-surface-100 p-3 shadow-md dark:bg-surface-800">
      <View className="h-[132px] w-[88px] animate-pulse rounded-lg bg-surface-200 dark:bg-surface-700" />
      <View className="min-w-0 flex-1 justify-between gap-3 py-0.5">
        <View className="gap-2">
          <View className="h-4 w-[75%] animate-pulse rounded bg-surface-200 dark:bg-surface-700" />
          <View className="h-3 w-[50%] animate-pulse rounded bg-surface-200 dark:bg-surface-700" />
        </View>
        <View className="h-4 w-20 animate-pulse rounded bg-surface-200 dark:bg-surface-700" />
      </View>
    </View>
  );
}

export function WishlistCardSkeleton() {
  return (
    <View className="flex-row items-center gap-3 overflow-hidden rounded-xl bg-surface-100 p-4 shadow-sm dark:bg-surface-800">
      <View className="min-w-0 flex-1 gap-2">
        <View className="h-4 w-[66%] animate-pulse rounded bg-surface-200 dark:bg-surface-700" />
        <View className="h-3 w-24 animate-pulse rounded bg-surface-200 dark:bg-surface-700" />
      </View>
      <View className="h-4 w-4 animate-pulse rounded bg-surface-200 dark:bg-surface-700" />
    </View>
  );
}

export function DetailSkeleton() {
  return (
    <View className="gap-4 p-4">
      <View className="aspect-[2/3] w-full max-w-[220px] self-center animate-pulse rounded-xl bg-surface-200 dark:bg-surface-700" />
      <View className="h-7 w-[80%] animate-pulse rounded-lg bg-surface-200 dark:bg-surface-700" />
      <View className="h-4 w-full animate-pulse rounded bg-surface-200 dark:bg-surface-700" />
      <View className="h-4 w-full animate-pulse rounded bg-surface-200 dark:bg-surface-700" />
      <View className="h-4 w-[80%] animate-pulse rounded bg-surface-200 dark:bg-surface-700" />
      <View className="mt-2 flex-row gap-3">
        <View className="h-10 flex-1 animate-pulse rounded-xl bg-surface-200 dark:bg-surface-700" />
        <View className="h-10 flex-1 animate-pulse rounded-xl bg-surface-200 dark:bg-surface-700" />
      </View>
    </View>
  );
}
