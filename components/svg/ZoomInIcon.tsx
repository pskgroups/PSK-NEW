import React from 'react';
import Svg, { Circle, Line } from 'react-native-svg';

interface ZoomInIconProps {
  width?: number;
  height?: number;
  color?: string;
}

export default function ZoomInIcon({ width = 24, height = 24, color = '#000000' }: ZoomInIconProps) {
  return (
    <Svg width={width} height={height} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <Circle cx="11" cy="11" r="8" />
    </Svg>
  );
}