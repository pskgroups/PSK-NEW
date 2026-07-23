import React from 'react';
import Svg, { Path, Rect } from 'react-native-svg';

interface QrCodeIconProps {
  width?: number;
  height?: number;
  color?: string;
}

export default function QrCodeIcon({ width = 24, height = 24, color = '#000000' }: QrCodeIconProps) {
  return (
    <Svg width={width} height={height} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <Rect width="5" height="5" x="3" y="3" rx="1" />
      <Rect width="5" height="5" x="16" y="3" rx="1" />
      <Rect width="5" height="5" x="3" y="16" rx="1" />
      <Path d="M21 16h-3" />
      <Path d="M21 21h-3" />
      <Path d="M12 7v3" />
      <Path d="M12 16v3" />
      <Path d="M16 7h3" />
      <Path d="M16 12h3" />
    </Svg>
  );
}

