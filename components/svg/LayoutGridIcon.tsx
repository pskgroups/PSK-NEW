import React from 'react';
import { Svg, Path } from 'react-native-svg';

interface LayoutGridIconProps {
    width?: number;
    height?: number;
    color?: string;
}

export default function LayoutGridIcon({ width = 24, height = 24, color = 'currentColor' }: LayoutGridIconProps) {
return (
    <Svg width={width} height={height} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <Path d="M3 3h7v7H3zM14 3h7v7h-7zM14 14h7v7h-7zM3 14h7v7H3z" />
    </Svg>
  );
}