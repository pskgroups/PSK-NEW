import Svg, { Rect } from "react-native-svg"

interface PauseIconProps {
  width?: number;
  height?: number;
  color?: string;
}

export default function PauseIcon({ width = 24, height = 24, color = '#000000' }: PauseIconProps) {
  return (
    <Svg width={width} height={height} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <Rect x="14" y="3" width="5" height="18" rx="1" />
      <Rect x="5" y="3" width="5" height="18" rx="1" />
    </Svg>
  );
}