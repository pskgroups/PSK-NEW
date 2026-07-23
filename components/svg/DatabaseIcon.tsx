import Svg, { Ellipse, Path } from 'react-native-svg';

interface DatabaseIconProps {
  width?: number;
  height?: number;
  color?: string;
}

export default function DatabaseIcon({ width = 24, height = 24, color = '#000000' }: DatabaseIconProps) {
  return (
    <Svg width={width} height={height} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <Ellipse cx="12" cy="5" rx="9" ry="3" />  
      <Path d="M12 12h.01" />
      <Path d="M12 16h.01" />
      <Path d="M12 20h.01" />
    </Svg>
  );
}