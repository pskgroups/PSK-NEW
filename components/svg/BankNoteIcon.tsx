import React from 'react';
import Svg, { Rect, Circle, Path } from 'react-native-svg';

interface BankNoteIconProps {
  width?: number;
  height?: number;
  color?: string;
}

export default function BankNoteIcon({
  width = 24,
  height = 24,
  color = '#000000',
}: BankNoteIconProps) {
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
      <Rect width={20} height={12} x={2} y={6} rx={2} />
      <Circle cx={12} cy={12} r={2} />
      <Path d="M6 12h.01" />
      <Path d="M18 12h.01" />
    </Svg>
  );
}