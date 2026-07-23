import React from 'react';
import Svg, { Path } from 'react-native-svg';

interface CheckCheckIconProps {
  width?: number;
  height?: number;
  color?: string;
}

export default function CheckCheckIcon({ width = 24, height = 24, color = '#000000' }: CheckCheckIconProps) {
  return (
    <Svg width={width} height={height} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <Path d="M18 6 7 17l-5-5" />
      <Path d="m22 10-7.5 7.5L13 16" />
    </Svg>
  );
}

