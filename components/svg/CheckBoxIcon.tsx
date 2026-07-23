import React from 'react';
import Svg, { Rect, Path } from 'react-native-svg';

interface CheckBoxIconProps {
  width?: number;
  height?: number;
  color?: string;
}

export default function CheckBoxIcon({
  width = 24,
  height = 24,
  color = '#000000',
}: CheckBoxIconProps) {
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
      <Rect width={18} height={18} x={3} y={3} rx={2} />
      <Path d="m9 12 2 2 4-4" />
    </Svg>
  );
}