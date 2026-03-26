import type { ReactNode } from "react";
import {
  ActivityIndicator,
  Pressable,
  Text,
  View,
} from "react-native";

export interface ButtonProps {
  title: string;
  onPress: () => void;
  variant?: "primary" | "secondary" | "danger" | "ghost";
  size?: "sm" | "md" | "lg";
  loading?: boolean;
  disabled?: boolean;
  fullWidth?: boolean;
  icon?: ReactNode;
}

const variantClasses = {
  primary: "bg-primary-600 active:bg-primary-700",
  secondary: "bg-surface-700 active:bg-surface-600 dark:bg-surface-700",
  danger: "bg-danger active:opacity-90",
  ghost: "bg-transparent active:bg-surface-200/50 dark:active:bg-surface-700/50",
} as const;

const textVariantClasses = {
  primary: "text-white",
  secondary: "text-white",
  danger: "text-white",
  ghost: "text-primary-600 dark:text-primary-400",
} as const;

const sizeClasses = {
  sm: "px-3 py-1.5 rounded-lg",
  md: "px-4 py-2.5 rounded-xl",
  lg: "px-5 py-3.5 rounded-xl",
} as const;

const textSizeClasses = {
  sm: "text-sm",
  md: "text-base",
  lg: "text-lg",
} as const;

export function Button({
  title,
  onPress,
  variant = "primary",
  size = "md",
  loading = false,
  disabled = false,
  fullWidth = false,
  icon,
}: ButtonProps) {
  const isDisabled = disabled || loading;

  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      className={`flex-row items-center justify-center gap-2 ${variantClasses[variant]} ${sizeClasses[size]} ${
        fullWidth ? "w-full" : ""
      } ${isDisabled ? "opacity-50" : ""}`}
    >
      {loading ? (
        <ActivityIndicator
          color={variant === "ghost" ? "#6366f1" : "#ffffff"}
        />
      ) : (
        <>
          {icon ? <View>{icon}</View> : null}
          <Text
            className={`font-semibold ${textVariantClasses[variant]} ${textSizeClasses[size]}`}
          >
            {title}
          </Text>
        </>
      )}
    </Pressable>
  );
}
