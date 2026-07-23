import * as React from "react";
import { StyleProp, StyleSheet, Text, TextStyle, View, ViewStyle } from "react-native";

interface BadgeProps {
  children: React.ReactNode;
  variant?: "default" | "secondary" | "destructive" | "outline" | "green";
  className?: string;
  style?: StyleProp<ViewStyle>;
}

const variantStyles: Record<string, ViewStyle> = {
  default: {
    backgroundColor: "#003366",
    borderColor: "transparent",
  },
  secondary: {
    backgroundColor: "#f3f4f6",
    borderColor: "transparent",
  },
  destructive: {
    backgroundColor: "#dc2626",
    borderColor: "transparent",
  },
  outline: {
    backgroundColor: "transparent",
    borderColor: "#d1d5db",
    borderWidth: 1,
  },
  green: {
    backgroundColor: "#078439",
    borderColor: "transparent",
  },
};

const variantTextStyles: Record<string, TextStyle> = {
  default: {
    color: "#ffffff",
  },
  secondary: {
    color: "#111827",
  },
  destructive: {
    color: "#ffffff",
  },
  outline: {
    color: "#111827",
  },
  green: {
    color: "#ffffff",
  },
};

function Badge({ children, variant = "default", style }: BadgeProps) {
  // Wrap children in Text if it's not already a React element (handles strings, numbers, etc.)
  const renderChildren = () => {
    if (React.isValidElement(children)) {
      return children;
    }
    return <Text style={[styles.text, variantTextStyles[variant]]}>{children}</Text>;
  };

  return (
    <View style={[styles.base, variantStyles[variant], style]}>
      {renderChildren()}
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  text: {
    fontSize: 12,
    fontWeight: "500",
  },
});

// For compatibility
const badgeVariants = () => "";

export { Badge, badgeVariants };

