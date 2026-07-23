import React from 'react';
import Svg, { Rect, Line } from 'react-native-svg';

interface CreditCardIconProps {
  width?: number;
  height?: number;
  color?: string;
  fill?: string;
}

export default function CreditCardIcon({
  width = 24,
  height = 24,
  color = '#000000',
  fill = 'none',
}: CreditCardIconProps) {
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
      <Rect width={20} height={14} x={2} y={5} rx={2} />
      <Line x1={2} x2={22} y1={10} y2={10} />
    </Svg>
  );
}