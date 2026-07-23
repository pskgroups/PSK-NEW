import React from 'react';
import Svg, { Circle, Path } from 'react-native-svg';

interface UserCheckIconProps {
  width?: number;
  height?: number;
  color?: string;
}

export default function UserCheckIcon({
  width = 24,
  height = 24,
  color = '#000000',
}: UserCheckIconProps) {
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
      <Path d="m16 11 2 2 4-4" />
      <Path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <Circle cx={9} cy={7} r={4} />
    </Svg>
  );
}
