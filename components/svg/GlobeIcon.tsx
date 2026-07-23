import React from 'react';
import Svg, { Path, Circle } from 'react-native-svg';

interface GlobeIconProps {
  width?: number;
  height?: number;
  color?: string;
}

export default function GlobeIcon({ width = 24, height = 24, color = '#000000' }: GlobeIconProps) {
  return (
    <Svg width={width} height={height} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <Circle cx="12" cy="12" r="10" />
      <Path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20" />
      <Path d="M2 12h20" />
    </Svg>
  );
}