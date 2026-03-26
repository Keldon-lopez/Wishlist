import { Text, TextInput, View } from "react-native";

export interface InputProps {
  label?: string;
  placeholder?: string;
  value: string;
  onChangeText: (text: string) => void;
  secureTextEntry?: boolean;
  error?: string;
  autoCapitalize?: "none" | "sentences" | "words" | "characters";
  keyboardType?: "default" | "email-address" | "numeric";
}

export function Input({
  label,
  placeholder,
  value,
  onChangeText,
  secureTextEntry,
  error,
  autoCapitalize = "none",
  keyboardType = "default",
}: InputProps) {
  return (
    <View className="gap-1.5">
      {label ? (
        <Text className="text-sm font-medium text-surface-700 dark:text-surface-300">
          {label}
        </Text>
      ) : null}
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor="#64748b"
        secureTextEntry={secureTextEntry}
        autoCapitalize={autoCapitalize}
        keyboardType={keyboardType}
        className="rounded-xl border border-surface-300 bg-surface-100 px-4 py-3 text-base text-surface-900 dark:border-surface-600 dark:bg-surface-800 dark:text-white"
      />
      {error ? (
        <Text className="text-sm text-danger">{error}</Text>
      ) : null}
    </View>
  );
}
