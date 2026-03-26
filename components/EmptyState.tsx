import { Text, View } from "react-native";
import { Button } from "./Button";

export interface EmptyStateProps {
  icon: string;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function EmptyState({
  icon,
  title,
  description,
  actionLabel,
  onAction,
}: EmptyStateProps) {
  return (
    <View className="items-center justify-center gap-4 px-6 py-12">
      <View className="h-24 w-24 items-center justify-center rounded-3xl border border-dashed border-surface-300 bg-surface-100 dark:border-surface-600 dark:bg-surface-800/80">
        <Text className="text-5xl">{icon}</Text>
      </View>
      <Text className="text-center text-xl font-bold text-surface-900 dark:text-white">
        {title}
      </Text>
      <Text className="max-w-sm text-center text-base leading-normal text-surface-600 dark:text-surface-400">
        {description}
      </Text>
      {actionLabel && onAction ? (
        <Button title={actionLabel} onPress={onAction} variant="primary" />
      ) : null}
    </View>
  );
}
