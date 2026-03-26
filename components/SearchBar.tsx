import { Pressable, Text, TextInput, View } from "react-native";

export interface SearchBarProps {
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  onClear?: () => void;
  autoFocus?: boolean;
}

export function SearchBar({
  value,
  onChangeText,
  placeholder = "Search…",
  onClear,
  autoFocus,
}: SearchBarProps) {
  const showClear = value.length > 0;

  return (
    <View className="flex-row items-center gap-2 rounded-xl border border-surface-300 bg-surface-100 px-3 py-2 dark:border-surface-600 dark:bg-surface-800">
      <Text className="text-base text-surface-500 dark:text-surface-400">
        🔍
      </Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor="#64748b"
        autoFocus={autoFocus}
        autoCapitalize="none"
        autoCorrect={false}
        className="min-h-[40px] flex-1 py-1 text-base text-surface-900 dark:text-white"
      />
      {showClear ? (
        <Pressable
          onPress={() => {
            onClear?.();
            onChangeText("");
          }}
          hitSlop={8}
          className="rounded-full bg-surface-300 px-2 py-0.5 active:opacity-70 dark:bg-surface-600"
        >
          <Text className="text-sm font-semibold text-surface-700 dark:text-surface-200">
            ✕
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}
