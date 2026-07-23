import React from 'react';
import Svg, { Path, Polyline } from 'react-native-svg';

interface TrendingDownIconProps {
  width?: number;
  height?: number;
  color?: string;
}

export default function TrendingDownIcon({ width = 24, height = 24, color = '#000000' }: TrendingDownIconProps) {
  return (
    <Svg width={width} height={height} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <Polyline points="22 17 13.5 8.5 8.5 13.5 2 7" />
      <Polyline points="16 17 22 17 22 11" />
    </Svg>
  );
}

