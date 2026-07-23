import React from 'react';
import Svg, { Circle, Path } from 'react-native-svg';

interface ArrowDownCircleIconProps {
  width?: number;
  height?: number;
  color?: string;
}

export default function ArrowDownCircleIcon({
  width = 24,
  height = 24,
  color = '#000000',
}: ArrowDownCircleIconProps) {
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
      <Path d="M12 8v8" />
      <Path d="m8 12 4 4 4-4" />
    </Svg>
  );
}