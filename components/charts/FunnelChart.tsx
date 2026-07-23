import React from 'react';
import { StyleSheet, View, Text } from 'react-native';
import Svg, { Polygon, Text as SvgText, G } from 'react-native-svg';
import { FunnelProps, ChartDataPoint } from './types';
import { getColor, calculateMaxValue, defaultColors } from './utils';

export const FunnelChart: React.FC<FunnelProps> = ({
  data,
  width = 300,
  height = 400,
  colors = defaultColors,
  showLabels = true,
}) => {
  const maxValue = calculateMaxValue(data);
  const segmentCount = data.length;
  const segmentHeight = (height - 40) / segmentCount;
  const topWidth = width * 0.8;
  const bottomWidth = width * 0.3;
  const widthDifference = topWidth - bottomWidth;
  const centerX = width / 2;

  return (
    <View style={[styles.container, { width, height }]}>
      <Svg width={width} height={height}>
        {data.map((item, index) => {
          const segmentTop = 20 + index * segmentHeight;
          const segmentBottom = 20 + (index + 1) * segmentHeight;

          // Calculate width based on value (inverse - larger values are wider)
          const normalizedValue = item.value / maxValue;
          const topWidthCurrent = topWidth - (widthDifference * index) / segmentCount;
          const bottomWidthCurrent = topWidth - (widthDifference * (index + 1)) / segmentCount;

          // Adjust width based on value
          const adjustedTopWidth = topWidthCurrent * normalizedValue;
          const adjustedBottomWidth = bottomWidthCurrent * normalizedValue;

          const topLeftX = centerX - adjustedTopWidth / 2;
          const topRightX = centerX + adjustedTopWidth / 2;
          const bottomLeftX = centerX - adjustedBottomWidth / 2;
          const bottomRightX = centerX + adjustedBottomWidth / 2;

          const color = item.color || getColor(index, colors);

          const points = [
            `${topLeftX},${segmentTop}`,
            `${topRightX},${segmentTop}`,
            `${bottomRightX},${segmentBottom}`,
            `${bottomLeftX},${segmentBottom}`,
          ].join(' ');

          return (
            <G key={index}>
              <Polygon points={points} fill={color} stroke="#fff" strokeWidth={2} />
              {showLabels && (
                <>
                  <SvgText
                    x={centerX}
                    y={segmentTop + segmentHeight / 2 - 5}
                    fontSize="14"
                    fill="#fff"
                    textAnchor="middle"
                    fontWeight="bold"
                  >
                    {item.label || `Stage ${index + 1}`}
                  </SvgText>
                  <SvgText
                    x={centerX}
                    y={segmentTop + segmentHeight / 2 + 12}
                    fontSize="12"
                    fill="#fff"
                    textAnchor="middle"
                  >
                    {item.value}
                  </SvgText>
                </>
              )}
            </G>
          );
        })}
      </Svg>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});

