import React from 'react';
import Svg, { Path, Line } from 'react-native-svg';

interface WifiIconProps {
  width?: number;
  height?: number;
  color?: string;
}

export default function WifiIcon({ width = 24, height = 24, color = '#000000' }: WifiIconProps) {
  return (
    <Svg width={width} height={height} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <Path d="M12 20h.01" />
      <Path d="M2 8.82a15 15 0 0 1 20 0" />
      <Path d="M5 12.859a10 10 0 0 1 14 0" />
      <Path d="M8.5 16.429a5 5 0 0 1 7 0" />
    </Svg>
  );
}

