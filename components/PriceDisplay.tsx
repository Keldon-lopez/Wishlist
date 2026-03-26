import { Text, View } from "react-native";

export interface PriceDisplayProps {
  currentPrice: number | null;
  originalPrice?: number | null;
  lowestPrice?: number | null;
  discountPercent?: number;
  size?: "sm" | "md" | "lg";
}

function formatMoney(value: number): string {
  return `$${value.toFixed(2)}`;
}

const sizeClasses = {
  sm: "text-sm",
  md: "text-base",
  lg: "text-xl",
} as const;

export function PriceDisplay({
  currentPrice,
  originalPrice,
  lowestPrice,
  discountPercent,
  size = "md",
}: PriceDisplayProps) {
  const baseText = sizeClasses[size];
  const isDiscounted =
    originalPrice != null &&
    currentPrice != null &&
    originalPrice > currentPrice;

  const isHistoricalLow =
    currentPrice != null &&
    lowestPrice != null &&
    currentPrice <= lowestPrice;

  if (currentPrice === null) {
    return (
      <Text className={`font-medium text-surface-500 dark:text-surface-400 ${baseText}`}>
        N/A
      </Text>
    );
  }

  if (currentPrice === 0) {
    return (
      <View className="flex-row flex-wrap items-center gap-2">
        <Text
          className={`font-semibold text-success ${baseText}`}
        >
          Free
        </Text>
        {isHistoricalLow && (
          <Text className="text-xs font-medium text-warning">
            Historical Low!
          </Text>
        )}
      </View>
    );
  }

  return (
    <View className="gap-1">
      <View className="flex-row flex-wrap items-baseline gap-2">
        <Text
          className={`font-semibold ${
            isDiscounted
              ? "text-success"
              : "text-surface-900 dark:text-white"
          } ${baseText}`}
        >
          {formatMoney(currentPrice)}
        </Text>
        {isDiscounted && originalPrice != null && (
          <Text
            className={`text-surface-500 line-through dark:text-surface-400 ${
              size === "lg" ? "text-base" : "text-sm"
            }`}
          >
            {formatMoney(originalPrice)}
          </Text>
        )}
        {discountPercent != null && discountPercent > 0 && (
          <View className="rounded-md bg-success/15 px-1.5 py-0.5">
            <Text className="text-xs font-bold text-success">
              -{Math.round(discountPercent)}%
            </Text>
          </View>
        )}
      </View>
      {isHistoricalLow && (
        <Text className="text-xs font-semibold text-warning">
          Historical Low!
        </Text>
      )}
    </View>
  );
}
