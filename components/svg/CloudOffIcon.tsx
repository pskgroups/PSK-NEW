import React from 'react';
import Svg, { Path, Line } from 'react-native-svg';

interface CloudOffIconProps {
  width?: number;
  height?: number;
  color?: string;
}

export default function CloudOffIcon({ width = 24, height = 24, color = '#000000' }: CloudOffIconProps) {
  return (
    <Svg width={width} height={height} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <Path d="m2 2 20 20" />
      <Path d="M5.782 5.782A7 7 0 0 0 9 19h8.5a4.5 4.5 0 0 0 1.307-.193m-2.307-2.307A4.5 4.5 0 0 0 17.5 10h-1.79A7.008 7.008 0 0 0 10 5.07" />
    </Svg>
  );
}

