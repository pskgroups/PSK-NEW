import React from 'react';
import Svg, { Path } from 'react-native-svg';

interface XIconProps {
  width?: number;
  height?: number;
  color?: string;
}

export default function XIcon({ width = 24, height = 24, color = '#000000' }: XIconProps) {
  return (
    <Svg width={width} height={height} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <Path d="M18 6 6 18" />
      <Path d="m6 6 12 12" />
    </Svg>
  );
}

