import React from 'react';
import Svg, { Circle } from 'react-native-svg';

interface CircleIconProps {
  width?: number;
  height?: number;
  color?: string;
}

export default function CircleIcon({ width = 24, height = 24, color = '#000000' }: CircleIconProps) {
  return (
    <Svg width={width} height={height} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <Circle cx="12" cy="12" r="10" />
    </Svg>
  );
}

