import React from 'react';
import Svg, { Path, Rect, Line } from 'react-native-svg';

interface CalendarIconProps {
  width?: number;
  height?: number;
  color?: string;
}

export default function CalendarIcon({ width = 24, height = 24, color = '#000000' }: CalendarIconProps) {
  return (
    <Svg width={width} height={height} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <Rect width="18" height="18" x="3" y="4" rx="2" ry="2" />
      <Line x1="16" x2="16" y1="2" y2="6" />
      <Line x1="8" x2="8" y1="2" y2="6" />
      <Line x1="3" x2="21" y1="10" y2="10" />
    </Svg>
  );
}

