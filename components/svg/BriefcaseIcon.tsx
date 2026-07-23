import React from 'react';
import Svg, { Path, Rect } from 'react-native-svg';

interface BriefcaseIconProps {
  width?: number;
  height?: number;
  color?: string;
}

export default function BriefcaseIcon({ width = 24, height = 24, color = '#000000' }: BriefcaseIconProps) {
  return (
    <Svg width={width} height={height} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <Path d="M16 20V4a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" />
      <Rect width="20" height="14" x="2" y="6" rx="2" />
    </Svg>
  );
}

