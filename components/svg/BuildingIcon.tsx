import React from 'react';
import Svg, { Path, Rect } from 'react-native-svg';

interface Building2IconProps {
  width?: number;
  height?: number;
  color?: string;
}

export default function Building2Icon({ width = 24, height = 24, color = '#000000' }: Building2IconProps) {
  return (
    <Svg width={width} height={height} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <Path d="M12 10h.01" />
      <Path d="M12 14h.01" />
      <Path d="M12 6h.01" />
      <Path d="M16 10h.01" />
      <Path d="M16 14h.01" />
      <Path d="M16 6h.01" />
      <Path d="M8 10h.01" />
      <Path d="M8 14h.01" />
      <Path d="M8 6h.01" />
      <Path d="M9 22v-3a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v3" />
      <Rect x="4" y="2" width="16" height="20" rx="2" />
    </Svg>
  );
}