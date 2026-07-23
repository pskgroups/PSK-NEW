import React from 'react';
import Svg, { Circle, Path } from 'react-native-svg';

interface BikeIconProps {
  width?: number;
  height?: number;
  color?: string;
}

export default function BikeIcon({
  width = 24,
  height = 24,
  color = '#000000',
}: BikeIconProps) {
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
      <Circle cx={18.5} cy={17.5} r={3.5} />
      <Circle cx={5.5} cy={17.5} r={3.5} />
      <Circle cx={15} cy={5} r={1} />
      <Path d="M12 17.5V14l-3-3 4-3 2 3h2" />
    </Svg>
  );
}
