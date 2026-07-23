import React from 'react';
import Svg, { Path } from 'react-native-svg';

interface Building2IconProps {
  width?: number;
  height?: number;
  color?: string;
}

export default function Building2Icon({ width = 24, height = 24, color = '#000000' }: Building2IconProps) {
  return (
    <Svg width={width} height={height} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <Path d="M10 12h4" />
      <Path d="M10 8h4" />
      <Path d="M14 21v-3a2 2 0 0 0-4 0v3" />
      <Path d="M6 10H4a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-2" />
      <Path d="M6 21V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16" />
    </Svg>
  );
}



