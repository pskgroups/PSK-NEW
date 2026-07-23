import React from 'react';
import Svg, { Path, Circle } from 'react-native-svg';

interface ClockIconProps {
  width?: number;
  height?: number;
  color?: string;
}

export default function ClockIcon({ width = 24, height = 24, color = '#000000' }: ClockIconProps) {
  return (
    <Svg width={width} height={height} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <Circle cx="12" cy="12" r="10" />
      <Path d="M12 6v6l4 2" />
    </Svg>
  );
}

