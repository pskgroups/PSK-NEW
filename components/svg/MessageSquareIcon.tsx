import React from 'react';
import Svg, { Path } from 'react-native-svg';

interface MessageSquareIconProps {
  width?: number;
  height?: number;
  color?: string;
}

export default function MessageSquareIcon({ width = 24, height = 24, color = '#000000' }: MessageSquareIconProps) {
  return (
    <Svg width={width} height={height} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <Path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
    </Svg>
  );
}

