import React from 'react';
import Svg, { Path } from 'react-native-svg';

interface ReceiptIconProps {
  width?: number;
  height?: number;
  color?: string;
}

export default function ReceiptIcon({ width = 24, height = 24, color = '#FFFFFF' }: ReceiptIconProps) {
  return (
    <Svg width={width} height={height} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <Path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z" />
      <Path d="M14 8H8" />
      <Path d="M16 12H8" />
      <Path d="M13 16H8" />
    </Svg>
  );
}

