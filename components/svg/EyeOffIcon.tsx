import React from 'react';
import Svg, { Path, Line } from 'react-native-svg';

interface EyeOffIconProps {
  width?: number;
  height?: number;
  color?: string;
}

export default function EyeOffIcon({ width = 24, height = 24, color = '#000000' }: EyeOffIconProps) {
  return (
    <Svg width={width} height={height} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <Path d="M9.88 9.88a3 3 0 1 0 4.24 4.24" />
      <Path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68" />
      <Path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61" />
      <Line x1="2" x2="22" y1="2" y2="22" />
    </Svg>
  );
}

