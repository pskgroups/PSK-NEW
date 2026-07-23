import React from 'react';
import Svg, { Circle, Path } from 'react-native-svg';

interface ArrowUpCircleIconProps {
  width?: number;
  height?: number;
  color?: string;
}

export default function ArrowUpCircleIcon({
  width = 24,
  height = 24,
  color = '#000000',
}: ArrowUpCircleIconProps) {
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
      <Circle cx={12} cy={12} r={10} />
      <Path d="m16 12-4-4-4 4" />
      <Path d="M12 16V8" />
    </Svg>
  );
}