import React from 'react';
import Svg, { Path } from 'react-native-svg';

interface FileSignatureIconProps {
  width?: number;
  height?: number;
  color?: string;
}

export default function FileSignatureIcon({ width = 24, height = 24, color = '#000000' }: FileSignatureIconProps) {
  return (
    <Svg width={width} height={height} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <Path d="M20 19.5v.5a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8.5L18 5.5" />
      <Path d="M8 18h1" />
      <Path d="M18.42 9.61a2.1 2.1 0 1 1 2.97 2.97L16.95 16 13 18l.75-3.95 4.67-4.44Z" />
    </Svg>
  );
}

