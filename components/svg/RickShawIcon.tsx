import React from "react";
import Svg, { Circle, Path } from "react-native-svg";

interface RickshawIconProps {
  width?: number;
  height?: number;
  color?: string;
}

export default function RickshawIcon({
  width = 24,
  height = 24,
  color = "#000000",
}: RickshawIconProps) {
  return (
    <Svg
      width={width}
      height={height}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {/* Rickshaw Body */}
      <Path d="M4 16h10l2-4h4" />
      <Path d="M6 16V10h6l2 2" />

      {/* Handle */}
      <Path d="M20 12l2-1" />

      {/* Seat / Roof */}
      <Path d="M7 10V7h5l2 2" />

      {/* Wheels */}
      <Circle cx="7" cy="18" r="2" />
      <Circle cx="17" cy="18" r="2" />
    </Svg>
  );
}
