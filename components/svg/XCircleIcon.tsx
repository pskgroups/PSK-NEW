import React from 'react';
import Svg, { Path, Circle } from 'react-native-svg';

interface XCircleIconProps {
  width?: number;
  height?: number;
  color?: string;
}

export default function XCircleIcon({ width = 24, height = 24, color = '#000000' }: XCircleIconProps) {
  return (
    <Svg width={width} height={height} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <Circle cx="12" cy="12" r="10" />
      <Path d="m15 9-6 6" />
      <Path d="m9 9 6 6" />
    </Svg>
  );
}

