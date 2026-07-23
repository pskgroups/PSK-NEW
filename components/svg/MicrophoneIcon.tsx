import React from 'react';
import Svg, { Path, Rect } from 'react-native-svg';

interface MicrophoneIconProps {
  width?: number;
  height?: number;
  color?: string;
}

export default function MicrophoneIcon({ width = 24, height = 24, color = 'currentColor' }: MicrophoneIconProps) {
  return (
    <Svg width={width} height={height} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <Path d="M12 19v3" />
    </Svg>
  );
}