import React from 'react';
import Svg, { Path } from 'react-native-svg';

interface MoonIconProps {
  width?: number;
  height?: number;
  color?: string;
}

export default function MoonIcon({ width = 24, height = 24, color = '#000000' }: MoonIconProps) {
  return (
    <Svg width={width} height={height} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <Path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
    </Svg>
  );
}

