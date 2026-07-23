import React from 'react';
import Svg, { Path } from 'react-native-svg';

interface ChevronLeftIconProps {
  width?: number;
  height?: number;
  color?: string;
}

export default function ChevronLeftIcon({ width = 24, height = 24, color = '#000000' }: ChevronLeftIconProps) {
  return (
    <Svg width={width} height={height} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <Path d="m15 18-6-6 6-6" />
    </Svg>
  );
}

