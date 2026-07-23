import React from 'react';
import Svg, { Path, Circle, Line } from 'react-native-svg';

interface Share2IconProps {
  width?: number;
  height?: number;
  color?: string;
}

export default function Share2Icon({ width = 24, height = 24, color = '#000000' }: Share2IconProps) {
  return (
    <Svg width={width} height={height} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <Circle cx="18" cy="5" r="3" />
      <Circle cx="6" cy="12" r="3" />
      <Circle cx="18" cy="19" r="3" />
      <Line x1="8.59" x2="15.42" y1="13.51" y2="17.49" />
      <Line x1="15.41" x2="8.59" y1="6.51" y2="10.49" />
    </Svg>
  );
}

