import React from 'react';
import Svg, { Path } from 'react-native-svg';

interface TestTubeDiagonalIconProps {
  width?: number;
  height?: number;
  color?: string;
}

export default function TestTubeDiagonalIcon({
  width = 24,
  height = 24,
  color = '#000000',
}: TestTubeDiagonalIconProps) {
  return (
    <Svg
      width={width}
      height={height}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <Path d="M21 7 6.82 21.18a2.83 2.83 0 0 1-3.99-.01a2.83 2.83 0 0 1 0-4L17 3" />
      <Path d="m16 2 6 6" />
      <Path d="M12 16H4" />
    </Svg>
  );
}