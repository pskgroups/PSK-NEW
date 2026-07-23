import * as React from "react";
import { StyleProp, StyleSheet, Text, TextStyle, TouchableOpacity, View, ViewStyle } from "react-native";

interface CardProps {
  children: React.ReactNode;
  className?: string;
  style?: StyleProp<ViewStyle>;
  onPress?: () => void;
  onClick?: () => void; // Alias for web compatibility
}

interface CardTextProps {
  children: React.ReactNode;
  className?: string;
  style?: StyleProp<TextStyle>;
}

function Card({ children, style, onPress, onClick }: CardProps) {
  const handlePress = onPress || onClick;

  if (handlePress) {
    return (
      <TouchableOpacity style={[styles.card, style]} onPress={handlePress} activeOpacity={0.7}>
        {children}
      </TouchableOpacity>
    );
  }

  return <View style={[styles.card, style]}>{children}</View>;
}

function CardHeader({ children, style }: CardProps) {
  return <View style={[styles.cardHeader, style]}>{children}</View>;
}

function CardTitle({ children, style }: CardTextProps) {
  return <Text style={[styles.cardTitle, style]}>{children}</Text>;
}

function CardDescription({ children, style }: CardTextProps) {
  return <Text style={[styles.cardDescription, style]}>{children}</Text>;
}

function CardAction({ children, style }: CardProps) {
  return <View style={[styles.cardAction, style]}>{children}</View>;
}

function CardContent({ children, style }: CardProps) {
  return <View style={[styles.cardContent, style]}>{children}</View>;
}

function CardFooter({ children, style }: CardProps) {
  return <View style={[styles.cardFooter, style]}>{children}</View>;
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: "#ffffff",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#e5e7eb",
    gap: 12,
    overflow: "hidden",
  },
  cardHeader: {
    gap: 6,
    paddingHorizontal: 16,
    paddingTop: 16,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#111827",
  },
  cardDescription: {
    fontSize: 14,
    color: "#6b7280",
  },
  cardAction: {
    alignSelf: "flex-end",
  },
  cardContent: {
    paddingHorizontal: 16,
  },
  cardFooter: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
});

export {
  Card, CardAction, CardContent, CardDescription, CardFooter, CardHeader, CardTitle
};

