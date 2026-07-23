import React from 'react';
import Svg, { Path } from 'react-native-svg';

interface SendIconProps {
  width?: number;
  height?: number;
  color?: string;
}

export default function SendIcon({ width = 24, height = 24, color = '#000000' }: SendIconProps) {
  return (
    <Svg width={width} height={height} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <Path d="m22 2-7 20-4-9-9-4Z" />
      <Path d="M22 2 11 13" />
    </Svg>
  );
}

