import React from 'react';
import Svg, { Path } from 'react-native-svg';

interface PieChart2IconProps {
  width?: number;
  height?: number;
  color?: string;
}

export default function PieChart2Icon({
  width = 24,
  height = 24,
  color = '#000000',
}: PieChart2IconProps) {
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
      <Path d="M21 12c.552 0 1.005-.449.95-.998a10 10 0 0 0-8.953-8.951c-.55-.055-.998.398-.998.95v8a1 1 0 0 0 1 1z" />
      <Path d="M21.21 15.89A10 10 0 1 1 8 2.83" />
    </Svg>
  );
}