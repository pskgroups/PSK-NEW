import React from 'react';
import Svg, { Path, Polyline } from 'react-native-svg';

interface TrendingUpIconProps {
  width?: number;
  height?: number;
  color?: string;
}

export default function TrendingUpIcon({ width = 24, height = 24, color = '#000000' }: TrendingUpIconProps) {
  return (
    <Svg width={width} height={height} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <Polyline points="22 7 13.5 15.5 8.5 10.5 2 17" />
      <Polyline points="16 7 22 7 22 13" />
    </Svg>
  );
}

