import { DimensionValue, StyleProp, ViewStyle } from 'react-native';
import Svg, { Path } from 'react-native-svg';

interface ChevronDownIconProps {
  width?: number;
  height?: number;
  color?: string;
  style?: StyleProp<ViewStyle>;
}

export default function ChevronDownIcon({ width = 24, height = 24, color = '#000000', style }: ChevronDownIconProps) {
  return (
    <Svg width={width} height={height} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={style}>
      <Path d="m6 9 6 6 6-6" />
    </Svg>
  );
}

