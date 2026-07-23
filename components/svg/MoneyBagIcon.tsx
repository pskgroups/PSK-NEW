import React from "react";
import Svg, { Path } from "react-native-svg";

interface MoneyBagIconProps {
  width?: number;
  height?: number;
  color?: string;
  fill?: string;
}

export default function MoneyBagIcon({
  width = 24,
  height = 24,
  color = "#000000",
  fill = "none",
}: MoneyBagIconProps) {
  return (
    <Svg
      width={width}
      height={height}
      viewBox="0 0 24 24"
      fill={fill}
      stroke={color}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {/* Bag Knot */}
      <Path d="M9 3h6l-2 3h-2z" />

      {/* Bag Neck */}
      <Path d="M8 6h8" />

      {/* Bag Body */}
      <Path d="M6 9c-2 2-3 4-3 7a7 7 0 0 0 7 5h4a7 7 0 0 0 7-5c0-3-1-5-3-7z" />

      {/* Dollar Symbol */}
      <Path d="M12 11v6" />
      <Path d="M10.5 13.5c0-1 1-1.5 1.5-1.5s1.5.5 1.5 1.5-1 1.5-1.5 1.5-1.5.5-1.5 1.5 1 1.5 1.5 1.5 1.5-.5 1.5-1.5" />
    </Svg>
  );
}