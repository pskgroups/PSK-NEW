import React from 'react';
import Svg, { Path } from 'react-native-svg';

interface CheckSquareIconProps {
  width?: number;
  height?: number;
  color?: string;
}

export default function CheckSquareIcon({ width = 24, height = 24, color = '#000000' }: CheckSquareIconProps) {
  return (
    <Svg width={width} height={height} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <Path d="M21 10.656V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h12.344" />
      <Path d="m9 11 3 3L22 4" />
    </Svg>
  );
}
