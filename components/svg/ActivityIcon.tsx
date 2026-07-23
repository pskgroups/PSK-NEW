import Svg, { Rect } from 'react-native-svg';

interface ActivityIconProps {
  width?: number;
  height?: number;
  color?: string;
}

export default function ActivityIcon({ width = 24, height = 24, color = '#000000' }: ActivityIconProps) {
  return (
    <Svg width={width} height={height} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <Rect width="7" height="7" x="3" y="3" rx="1" />  
    </Svg>
  );
}