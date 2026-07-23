import React from 'react';
import Svg, { Path } from 'react-native-svg';

interface FileCheckIconProps {
  width?: number;
  height?: number;
  color?: string;
}

export default function FileCheckIcon({
  width = 24,
  height = 24,
  color = '#000000',
}: FileCheckIconProps) {
  return (
    <Svg
      width={width}
      height={height}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <Path d="M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z" />
      <Path d="M14 2v5a1 1 0 0 0 1 1h5" />
      <Path d="m9 15 2 2 4-4" />
    </Svg>
  );
}
