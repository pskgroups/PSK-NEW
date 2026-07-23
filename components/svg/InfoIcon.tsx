import React from 'react';
import Svg, { Path, Circle } from 'react-native-svg';

interface InfoIconProps {
  width?: number;
  height?: number;
  color?: string;
}

export default function InfoIcon({ width = 24, height = 24, color = '#000000' }: InfoIconProps) {
  return (
    <Svg width={width} height={height} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <Circle cx="12" cy="12" r="10" />
      <Path d="M12 16v-4" />
      <Path d="M12 8h.01" />
    </Svg>
  );
}

