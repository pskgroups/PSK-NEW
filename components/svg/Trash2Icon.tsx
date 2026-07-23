import React from 'react';
import Svg, { Path, Line } from 'react-native-svg';

interface Trash2IconProps {
  width?: number;
  height?: number;
  color?: string;
}

export default function Trash2Icon({ width = 24, height = 24, color = '#000000' }: Trash2IconProps) {
  return (
    <Svg width={width} height={height} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <Path d="M3 6h18" />
      <Path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
      <Path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
      <Line x1="10" x2="10" y1="11" y2="17" />
      <Line x1="14" x2="14" y1="11" y2="17" />
    </Svg>
  );
}

