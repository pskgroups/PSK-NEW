import React from 'react';
import Svg, { Path } from 'react-native-svg';

interface AlertTriangleIconProps {
  width?: number;
  height?: number;
  color?: string;
  fill?: string;
}

export default function AlertTriangleIcon({ width = 24, height = 24, color = '#000000', fill = 'none' }: AlertTriangleIconProps) {
  return (
    <Svg width={width} height={height} viewBox="0 0 24 24" fill={fill} stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <Path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
      <Path d="M12 9v4" />
      <Path d="M12 17h.01" />
    </Svg>
  );
}

