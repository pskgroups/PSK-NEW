import React from 'react';
import Svg, { Path } from 'react-native-svg';

interface FileIconProps {
  width?: number;
  height?: number;
  color?: string;
}

export default function FileIcon({ width = 24, height = 24, color = '#000000' }: FileIconProps) {
  return (
    <Svg width={width} height={height} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <Path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z" />
      <Path d="M14 2v4a2 2 0 0 0 2 2h4" />
    </Svg>
  );
}

