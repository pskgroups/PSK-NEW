import React from 'react';
import Svg, { Path } from 'react-native-svg';

interface BookmarkIconProps {
  width?: number;
  height?: number;
  color?: string;
}

export default function BookmarkIcon({ width = 24, height = 24, color = '#000000' }: BookmarkIconProps) {
  return (
    <Svg width={width} height={height} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    </Svg>
  );
}