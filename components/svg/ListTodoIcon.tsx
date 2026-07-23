import React from 'react';
import Svg, { Path, Rect } from 'react-native-svg';

interface ListTodoIconProps {
  width?: number;
  height?: number;
  color?: string;
}

export default function ListTodoIcon({ width = 24, height = 24, color = '#000000' }: ListTodoIconProps) {
  return (
    <Svg width={width} height={height} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <Path d="M13 5h8" />
      <Path d="M13 12h8" />
      <Path d="M13 19h8" />
      <Path d="m3 17 2 2 4-4" />
      <Rect x="3" y="4" width="6" height="6" rx="1" />
    </Svg>
  );
}

