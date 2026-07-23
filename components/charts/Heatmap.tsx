import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Rect, Text as SvgText, G } from 'react-native-svg';
import { HeatmapProps } from './types';
import { calculateMaxValue, calculateMinValue, defaultColors } from './utils';

export const Heatmap: React.FC<HeatmapProps> = ({
  data,
  xLabels,
  yLabels,
  width = 400,
  height = 300,
  colors = ['#E3F2FD', '#90CAF9', '#42A5F5', '#1E88E5', '#1565C0'],
  showLabels = true,
}) => {
  const padding = 60;
  const cellWidth = (width - padding * 2) / xLabels.length;
  const cellHeight = (height - padding * 2) / yLabels.length;

  const values = data.map((d) => d.value);
  const maxValue = Math.max(...values);
  const minValue = Math.min(...values);
  const valueRange = maxValue - minValue || 1;

  const getColorForValue = (value: number): string => {
    const normalized = (value - minValue) / valueRange;
    const colorIndex = Math.floor(normalized * (colors.length - 1));
    return colors[colorIndex] || colors[colors.length - 1];
  };

  return (
    <View style={[styles.container, { width, height }]}>
      <Svg width={width} height={height}>
        {/* Y-axis labels */}
        {showLabels &&
          yLabels.map((label, index) => {
            const y = padding + index * cellHeight + cellHeight / 2;
            return (
              <SvgText
                key={`y-${index}`}
                x={padding / 2}
                y={y}
                fontSize="12"
                fill="#374151"
                textAnchor="middle"
                alignmentBaseline="middle"
              >
                {label}
              </SvgText>
            );
          })}

        {/* X-axis labels */}
        {showLabels &&
          xLabels.map((label, index) => {
            const x = padding + index * cellWidth + cellWidth / 2;
            return (
              <SvgText
                key={`x-${index}`}
                x={x}
                y={height - padding / 2}
                fontSize="12"
                fill="#374151"
                textAnchor="middle"
                alignmentBaseline="middle"
              >
                {label}
              </SvgText>
            );
          })}

        {/* Heatmap cells */}
        {data.map((item, index) => {
          const xIndex = xLabels.indexOf(item.x);
          const yIndex = yLabels.indexOf(item.y);

          if (xIndex === -1 || yIndex === -1) return null;

          const x = padding + xIndex * cellWidth;
          const y = padding + yIndex * cellHeight;
          const color = getColorForValue(item.value);

          return (
            <G key={index}>
              <Rect
                x={x}
                y={y}
                width={cellWidth - 2}
                height={cellHeight - 2}
                fill={color}
                stroke="#fff"
                strokeWidth={1}
              />
              {showLabels && (
                <SvgText
                  x={x + cellWidth / 2}
                  y={y + cellHeight / 2}
                  fontSize="10"
                  fill={item.value > (maxValue + minValue) / 2 ? '#fff' : '#374151'}
                  textAnchor="middle"
                  alignmentBaseline="middle"
                >
                  {item.value.toFixed(0)}
                </SvgText>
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

