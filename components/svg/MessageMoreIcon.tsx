import React from 'react';
import Svg, { Path } from 'react-native-svg';

interface MessageMoreIconProps {
  width?: number;
  height?: number;
  color?: string;
}

export default function MessageMoreIcon({
  width = 24,
  height = 24,
  color = '#000000',
}: MessageMoreIconProps) {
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
      <Path d="M22 17a2 2 0 0 1-2 2H6.828a2 2 0 0 0-1.414.586l-2.202 2.202A.71.71 0 0 1 2 21.286V5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2z" />
      <Path d="M12 11h.01" />
      <Path d="M16 11h.01" />
      <Path d="M8 11h.01" />
    </Svg>
  );
}