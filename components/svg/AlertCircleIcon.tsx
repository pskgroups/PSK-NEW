import React from 'react';
import Svg, { Path, Circle, Line } from 'react-native-svg';

interface AlertCircleIconProps {
  width?: number;
  height?: number;
  color?: string;
}

export default function AlertCircleIcon({ width = 24, height = 24, color = '#000000' }: AlertCircleIconProps) {
  return (
    <Svg width={width} height={height} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <Circle cx="12" cy="12" r="10" />
      <Line x1="12" x2="12" y1="8" y2="12" />
      <Line x1="12" x2="12.01" y1="16" y2="16" />
    </Svg>
  );
}

