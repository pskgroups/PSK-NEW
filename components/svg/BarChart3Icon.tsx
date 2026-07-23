import React from 'react';
import Svg, { Path } from 'react-native-svg';

interface BarChart3IconProps {
  width?: number;
  height?: number;
  color?: string;
}

export default function BarChart3Icon({ width = 24, height = 24, color = '#000000' }: BarChart3IconProps) {
  return (
    <Svg width={width} height={height} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <Path d="M3 3v18h18" />
      <Path d="M18 7v11" />
      <Path d="M13 12v6" />
      <Path d="M8 16v2" />
    </Svg>
  );
}

