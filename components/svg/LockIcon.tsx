import React from 'react';
import Svg, { Path, Rect } from 'react-native-svg';

interface LockIconProps {
  width?: number;
  height?: number;
  color?: string;
}

export default function LockIcon({ width = 24, height = 24, color = '#000000' }: LockIconProps) {
  return (
    <Svg width={width} height={height} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <Rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
      <Path d="M7 11V7a5 5 0 0 1 10 0v4" />
    </Svg>
  );
}

