import React from 'react';
import Svg, { Path } from 'react-native-svg';

interface CheckIconProps {
  width?: number;
  height?: number;
  color?: string;
}

export default function CheckIcon({ width = 24, height = 24, color = '#000000' }: CheckIconProps) {
  return (
    <Svg width={width} height={height} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <Path d="M20 6 9 17l-5-5" />
    </Svg>
  );
}

