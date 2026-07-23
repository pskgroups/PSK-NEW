import React from 'react';
import Svg, { Path } from 'react-native-svg';

interface MoveRightIconProps {
  width?: number;
  height?: number;
  color?: string;
}

export default function MoveRightIcon({
  width = 24,
  height = 24,
  color = '#000000',
}: MoveRightIconProps) {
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
      <Path d="M18 8L22 12L18 16" />
      <Path d="M2 12H22" />
    </Svg>
  );
}