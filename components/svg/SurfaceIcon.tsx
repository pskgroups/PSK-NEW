import React from 'react';
import Svg, { Path, Circle } from 'react-native-svg';

interface SurfaceIconProps {
  width?: number;
  height?: number;
  color?: string;
}

export default function SurfaceIcon({ width = 24, height = 24, color = '#000000' }: SurfaceIconProps) {
  return (
    <Svg width={width} height={height} viewBox="0 0 32 32" fill="none" stroke={color} strokeWidth="4">
      <Path d="M0 16h10.6667 A5.3333 5.3333 0 1 1 21.3333 16 H32 M21.3333 16 A5.3333 5.3333 0 1 1 10.6667 16" />
    </Svg>
  );
}