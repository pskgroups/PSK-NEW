import Svg, { Path } from 'react-native-svg';

interface PieChartIconProps {
  width?: number;
  height?: number;
  color?: string;
}

export default function PieChartIcon({ width = 24, height = 24, color = '#000000' }: PieChartIconProps) {
  return (
    <Svg width={width} height={height} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <Path d="M21 12c.552 0 1.005-.449.95-.998a10 10 0 0 0-8.953-8.951c-.55-.055-.998.398-.998.95v8a1 1 0 0 0 1 1z" /> 
    </Svg>
  );
}