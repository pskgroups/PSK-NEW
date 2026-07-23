import * as React from 'react';
import Svg, { Path } from 'react-native-svg';

interface ArrowDownIconProps {
  width?: number;
  height?: number;
  color?: string;
}

export default function ArrowDownIcon({
  width = 24,
  height = 24,
  color = 'currentColor',
}: ArrowDownIconProps) {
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
      <Path d="M8 18L12 22L16 18" />
      <Path d="M12 2V22" />
    </Svg>
  );
}