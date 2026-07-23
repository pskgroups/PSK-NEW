import React from 'react';
import Svg, { Path } from 'react-native-svg';

interface ChevronUpIconProps {
  width?: number;
  height?: number;
  color?: string;
}

export default function ChevronUpIcon({ width = 24, height = 24, color = 'currentColor' }: ChevronUpIconProps) {
  return (
    <Svg width={width} height={height} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <Path d="m18 15-6-6-6 6" />
    </Svg>
  );
}