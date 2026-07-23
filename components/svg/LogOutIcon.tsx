import React from 'react';
import Svg, { Path } from 'react-native-svg';

interface LogOutIconProps {
  width?: number;
  height?: number;
  color?: string;
}

export default function LogOutIcon({ width = 24, height = 24, color = '#FFFFFF' }: LogOutIconProps) {
  return (
    <Svg width={width} height={height} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <Path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
      <Path d="M16 17l5-5-5-5" />
      <Path d="M21 12H9" />
    </Svg>
  );
}

