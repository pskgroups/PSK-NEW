import React from 'react';
import Svg, { Path } from 'react-native-svg';

interface ZapIconProps {
  width?: number;
  height?: number;
  color?: string;
  fill?: string;
}

export default function ZapIcon({ width = 24, height = 24, color = '#000000', fill = 'none' }: ZapIconProps) {
  return (
    <Svg width={width} height={height} viewBox="0 0 24 24" fill={fill} stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <Path d="M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z" />
    </Svg>
  );
}

