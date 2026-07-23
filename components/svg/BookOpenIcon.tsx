import React from 'react';
import Svg, { Path } from 'react-native-svg';

interface BookOpenIconProps {
  width?: number;
  height?: number;
  color?: string;
}

export default function BookOpenIcon({ width = 24, height = 24, color = '#000000' }: BookOpenIconProps) {
  return (
    <Svg width={width} height={height} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <Path d="M12 7v14"/><Path d="M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z"/></Svg>
  );
}