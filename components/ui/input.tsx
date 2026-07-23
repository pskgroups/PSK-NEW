import * as React from "react";
import { StyleSheet, TextInput, TextInputProps, TextStyle } from "react-native";

// Web-compatible event type
interface WebChangeEvent {
  target: {
    value: string;
  };
}

// interface InputProps extends Omit<TextInputProps, 'style' | 'onChange'> {
//   className?: string;
//   style?: TextStyle;
//   type?: string;
//   required?: boolean;
//   onChange?: (e: WebChangeEvent) => void; // Web-style onChange;
//   label?: string;
//   replace?: string;
// }
interface InputProps extends Omit<TextInputProps, 'style' | 'onChange'> {
  className?: string;
  style?: TextStyle;
  type?: string;
  required?: boolean;
  onChangeText?: (text: string) => void; // ✅ use RN standard
  label?: string;
  onChange?: (e: WebChangeEvent) => void; // Web-style onChange;
  replace?: string;
}

function Input({ className, style, type, onChange, onChangeText, value, label, replace, ...props }: InputProps) {
  const secureTextEntry = type === "password";
  const keyboardType = type === "email" ? "email-address" : type === "number" ? "numeric" : "default";

  // Handle text changes with web compatibility
  const handleChangeText = (text: string) => {
    // Call onChangeText if provided (React Native style)
    onChangeText?.(text);

    // Call onChange with web-style event if provided
    if (onChange) {
      onChange({ target: { value: text } });
    }
  };

  return (
    <TextInput
      style={[styles.input, style]}
      secureTextEntry={secureTextEntry}
      keyboardType={keyboardType}
      placeholderTextColor="#9ca3af"
      value={value}
      onChangeText={handleChangeText}
      {...props}
    />
  );
}

const styles = StyleSheet.create({
  input: {
    height: 40,
    width: "100%",
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "#d1d5db",
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 14,
    color: "#111827",
    backgroundColor: "#ffffff",
  },
});

export { Input };
