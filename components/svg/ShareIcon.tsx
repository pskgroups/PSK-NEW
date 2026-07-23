import React from 'react';
import Svg, { Circle, Line } from 'react-native-svg';

interface ShareIconProps {
  width?: number;
  height?: number;
  color?: string;
}

export default function ShareIcon({ width = 24, height = 24, color = '#000000' }: ShareIconProps) {
  return (
    <Svg width={width} height={height} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <Circle cx="18" cy="5" r="3" />
    </Svg>
  );
}