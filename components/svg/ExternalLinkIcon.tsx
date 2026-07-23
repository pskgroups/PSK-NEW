import Svg, { Path } from "react-native-svg"

interface ExternalLinkIconProps {
  width?: number;
  height?: number;
  color?: string;
}

export default function ExternalLinkIcon({ width = 24, height = 24, color = '#000000' }: ExternalLinkIconProps) {
  return (
    <Svg width={width} height={height} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <Path d="M15 3h6v6" />
      <Path d="M10 14 21 3" />
      <Path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
    </Svg>
  );
}