import { Pressable, ScrollView, Text, View } from "react-native";
import type { WishlistSortOption } from "@/lib/types";

export interface SortPickerProps {
  value: WishlistSortOption;
  onChange: (option: WishlistSortOption) => void;
}

const OPTIONS: { value: WishlistSortOption; label: string }[] = [
  { value: "price_asc", label: "Price ↑" },
  { value: "price_desc", label: "Price ↓" },
  { value: "title_asc", label: "A-Z" },
  { value: "date_added", label: "Date Added" },
  { value: "discount", label: "Best Deals" },
];

export function SortPicker({ value, onChange }: SortPickerProps) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false}>
      <View className="flex-row gap-2 px-1 py-1">
        {OPTIONS.map((opt) => {
          const active = value === opt.value;
          return (
            <Pressable
              key={opt.value}
              onPress={() => onChange(opt.value)}
              className={`rounded-full px-4 py-2 active:opacity-90 ${
                active
                  ? "bg-primary-600"
                  : "bg-surface-200 dark:bg-surface-700"
              }`}
            >
              <Text
                className={`text-sm font-semibold ${
                  active
                    ? "text-white"
                    : "text-surface-800 dark:text-surface-200"
                }`}
              >
                {opt.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </ScrollView>
  );
}
