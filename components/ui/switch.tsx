import * as React from "react";
import { StyleSheet, TouchableOpacity, View, ViewStyle } from "react-native";

interface SwitchProps {
  checked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
  disabled?: boolean;
  className?: string;
  style?: ViewStyle;
}

function Switch({ checked = false, onCheckedChange, disabled = false, style }: SwitchProps) {
  return (
    <TouchableOpacity
      style={[
        styles.switch,
        checked && styles.switchChecked,
        disabled && styles.disabled,
        style,
      ]}
      onPress={() => !disabled && onCheckedChange?.(!checked)}
      activeOpacity={0.8}
      disabled={disabled}
    >
      <View
        style={[
          styles.thumb,
          checked && styles.thumbChecked,
        ]}
      />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  switch: {
    width: 44,
    height: 24,
    borderRadius: 12,
    backgroundColor: "#d1d5db",
    padding: 2,
    justifyContent: "center",
  },
  switchChecked: {
    backgroundColor: "#003366",
  },
  thumb: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: "#ffffff",
    boxShadow: "0px 1px 2px rgba(0, 0, 0, 0.15)",
    elevation: 2,
  },
  thumbChecked: {
    transform: [{ translateX: 20 }],
  },
  disabled: {
    opacity: 0.5,
  },
});

export { Switch };
