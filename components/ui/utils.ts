import { ImageStyle, StyleProp, StyleSheet, TextStyle, ViewStyle } from "react-native";

type Style = ViewStyle | TextStyle | ImageStyle | undefined | null | false;
type StyleValue = Style | StyleProp<Style>;

/**
 * Combine multiple styles into a single flattened style object.
 * React Native version of the web cn() utility.
 */
export function cn(...inputs: (StyleValue | StyleValue[])[]): ViewStyle & TextStyle & ImageStyle {
  const flattenedStyles = inputs
    .flat()
    .filter((style): style is Style => style !== undefined && style !== null && style !== false);

  return StyleSheet.flatten(flattenedStyles) as ViewStyle & TextStyle & ImageStyle;
}
