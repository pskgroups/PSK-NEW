import * as React from "react";
import { ActivityIndicator, StyleProp, StyleSheet, Text, TextStyle, TouchableOpacity, ViewStyle } from "react-native";

interface ButtonProps {
  children: React.ReactNode;
  variant?: "default" | "destructive" | "outline" | "secondary" | "ghost" | "link";
  size?: "default" | "sm" | "lg" | "icon";
  disabled?: boolean;
  onPress?: () => void;
  onClick?: () => void; // Alias for web compatibility
  className?: string;
  style?: StyleProp<ViewStyle>;
  type?: string;
  loading?: boolean;
}

const variantStyles: Record<string, ViewStyle> = {
  default: {
    backgroundColor: "#003366",
  },
  destructive: {
    backgroundColor: "#dc2626",
  },
  outline: {
    backgroundColor: "transparent",
    borderWidth: 1,
    borderColor: "#d1d5db",
  },
  secondary: {
    backgroundColor: "#f3f4f6",
  },
  ghost: {
    backgroundColor: "transparent",
  },
  link: {
    backgroundColor: "transparent",
  },
};

const variantTextStyles: Record<string, TextStyle> = {
  default: {
    color: "#ffffff",
  },
  destructive: {
    color: "#ffffff",
  },
  outline: {
    color: "#111827",
  },
  secondary: {
    color: "#111827",
  },
  ghost: {
    color: "#111827",
  },
  link: {
    color: "#003366",
    textDecorationLine: "underline",
  },
};

const sizeStyles: Record<string, ViewStyle> = {
  default: {
    height: 36,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  sm: {
    height: 32,
    paddingHorizontal: 12,
  },
  lg: {
    height: 40,
    paddingHorizontal: 24,
  },
  icon: {
    width: 36,
    height: 36,
    paddingHorizontal: 0,
  },
};

const sizeTextStyles: Record<string, TextStyle> = {
  default: {
    fontSize: 14,
  },
  sm: {
    fontSize: 12,
  },
  lg: {
    fontSize: 16,
  },
  icon: {
    fontSize: 14,
  },
};

function Button({
  children,
  variant = "default",
  size = "default",
  disabled = false,
  onPress,
  onClick, // Support web onClick as alias
  style,
  loading = false,
}: ButtonProps) {
  // Use onPress or onClick (web compatibility)
  const handlePress = () => {
    if (disabled || loading) return;  // ✅ guard
    onPress?.();
    onClick?.();
  };
  return (
    <TouchableOpacity
      style={[
        styles.base,
        variantStyles[variant],
        sizeStyles[size],
        disabled && styles.disabled,
        style,
      ]}
      onPress={() => requestAnimationFrame(() => handlePress())}
      disabled={disabled || loading}
      activeOpacity={0.7}
    >
      {loading ? (
        <ActivityIndicator color={variantTextStyles[variant].color} size="small" />
      ) : typeof children === "string" ? (
        <Text style={[styles.text, variantTextStyles[variant], sizeTextStyles[size]]}>
          {children}
        </Text>
      ) : (
        children
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 6,
    gap: 8,
  },
  text: {
    fontWeight: "500",
    textAlign: "center",
  },
  disabled: {
    opacity: 0.5,
  },
});

// For compatibility with web patterns
const buttonVariants = () => "";

export { Button, buttonVariants };
