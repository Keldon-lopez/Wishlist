import { Text, View } from "react-native";

export interface StoreBadgeProps {
  store: "steam" | "epic";
  size?: "sm" | "md";
}

const bg = {
  steam: "bg-steam",
  epic: "bg-epic",
} as const;

const textSize = {
  sm: "text-[10px] px-1.5 py-0.5",
  md: "text-xs px-2 py-1",
} as const;

const label = {
  steam: "Steam",
  epic: "Epic",
} as const;

export function StoreBadge({ store, size = "sm" }: StoreBadgeProps) {
  return (
    <View
      className={`self-start rounded-full ${bg[store]} ${textSize[size]}`}
    >
      <Text className="font-semibold text-white">{label[store]}</Text>
    </View>
  );
}
