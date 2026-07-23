import React from 'react';
import Svg, { Path, Line, Polyline } from 'react-native-svg';

interface DownloadIconProps {
  width?: number;
  height?: number;
  color?: string;
}

export default function DownloadIcon({ width = 24, height = 24, color = '#000000' }: DownloadIconProps) {
  return (
    <Svg width={width} height={height} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <Path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <Polyline points="7 10 12 15 17 10" />
      <Line x1="12" x2="12" y1="15" y2="3" />
    </Svg>
  );
}

