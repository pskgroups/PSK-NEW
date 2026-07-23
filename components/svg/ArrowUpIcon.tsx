import * as React from 'react';
import Svg, { Path } from 'react-native-svg';

interface ArrowUpIconProps {
  width?: number;
  height?: number;
  color?: string;
}

export default function ArrowUpIcon({
  width = 24,
  height = 24,
  color = 'currentColor',
}: ArrowUpIconProps) {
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
      <Path d="M8 6L12 2L16 6" />
      <Path d="M12 2V22" />
    </Svg>
  );
}