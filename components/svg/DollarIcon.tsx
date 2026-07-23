import React from 'react';
import Svg, { Line, Path } from 'react-native-svg';

interface DollarIconProps {
  width?: number;
  height?: number;
  color?: string;
}

export default function DollarIcon({
  width = 24,
  height = 24,
  color = '#000000',
}: DollarIconProps) {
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
      <Line x1="12" x2="12" y1="2" y2="22" />
      <Path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
    </Svg>
  );
}