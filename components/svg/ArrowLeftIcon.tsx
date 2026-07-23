import React from 'react';
import Svg, { Path, Line } from 'react-native-svg';

interface ArrowLeftIconProps {
  width?: number;
  height?: number;
  color?: string;
}

export default function ArrowLeftIcon({ width = 24, height = 24, color = '#000000' }: ArrowLeftIconProps) {
  return (
    <Svg width={width} height={height} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <Path d="m12 19-7-7 7-7" />
      <Path d="M19 12H5" />
    </Svg>
  );
}

