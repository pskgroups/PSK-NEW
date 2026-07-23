import React from 'react';
import Svg, { Path } from 'react-native-svg';

interface ScaleIconProps {
  width?: number;
  height?: number;
  color?: string;
}

export default function ScaleIcon({
  width = 24,
  height = 24,
  color = '#000000',
}: ScaleIconProps) {
  return (
    <Svg
      width={width}
      height={height}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <Path d="M12 3v18" />
      <Path d="m19 8 3 8a5 5 0 0 1-6 0zV7" />
      <Path d="M3 7h1a17 17 0 0 0 8-2 17 17 0 0 0 8 2h1" />
      <Path d="m5 8 3 8a5 5 0 0 1-6 0zV7" />
      <Path d="M7 21h10" />
    </Svg>
  );
}
