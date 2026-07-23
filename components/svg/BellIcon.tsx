import React from 'react';
import Svg, { Path } from 'react-native-svg';

interface BellIconProps {
  width?: number;
  height?: number;
  color?: string;
}

export default function BellIcon({ width = 24, height = 24, color = '#000000' }: BellIconProps) {
  return (
    <Svg width={width} height={height} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <Path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
      <Path d="M13.73 21a2 2 0 0 1-3.46 0" />
    </Svg>
  );
}

