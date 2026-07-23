import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Rect, Line, Text as SvgText, G } from 'react-native-svg';
import { WaterfallProps, ChartDataPoint } from './types';
import {
  calculateMaxValue,
  calculateMinValue,
  getColor,
  normalizeValue,
  formatNumber,
  defaultColors,
} from './utils';

export const WaterfallChart: React.FC<WaterfallProps> = ({
  data,
  width = 400,
  height = 200,
  padding = 20,
  showLabels = true,
  showGrid = true,
  colors = defaultColors,
  backgroundColor = 'transparent',
  showConnectors = true,
  connectorColor = '#6B7280',
}) => {
  const chartData = data as ChartDataPoint[];
  const chartWidth = width - padding * 2;
  const chartHeight = height - padding * 2 - (showLabels ? 30 : 0);

  // Calculate cumulative values for waterfall
  let cumulative = 0;
  const waterfallData = chartData.map((item) => {
    const start = cumulative;
    cumulative += item.value;
    return {
      ...item,
      start,
      end: cumulative,
      isPositive: item.value >= 0,
    };
  });

  const allValues = waterfallData.flatMap((d) => [d.start, d.end]);
  const maxValue = Math.max(...allValues, 0);
  const minValue = Math.min(...allValues, 0);
  const valueRange = maxValue - minValue || 1;

  const barWidth = chartWidth / (chartData.length * 2);
  const barSpacing = barWidth;

  return (
    <View style={[styles.container, { width, height, backgroundColor }]}>
      <Svg width={width} height={height}>
        {/* Grid lines */}
        {showGrid &&
          Array.from({ length: 5 }).map((_, i) => {
            const y = padding + (chartHeight / 5) * i;
            const value = maxValue - ((maxValue - minValue) / 5) * i;
            return (
              <G key={i}>
                <Line
                  x1={padding}
                  y1={y}
                  x2={width - padding}
                  y2={y}
                  stroke="#E5E7EB"
                  strokeWidth="1"
                  strokeDasharray="4,4"
                />
                <SvgText
                  x={padding - 5}
                  y={y + 4}
                  fontSize="10"
                  fill="#6B7280"
                  textAnchor="end"
                >
                  {formatNumber(value)}
                </SvgText>
              </G>
            );
          })}

        {/* Waterfall bars and connectors */}
        {waterfallData.map((item, index) => {
          const x = padding + index * (barWidth + barSpacing) + barSpacing;
          const startY = padding + chartHeight - normalizeValue(item.start, minValue, maxValue, chartHeight);
          const endY = padding + chartHeight - normalizeValue(item.end, minValue, maxValue, chartHeight);
          const barHeight = Math.abs(endY - startY);
          const barY = item.isPositive ? endY : startY;

          const color = item.color || (item.isPositive ? '#10B981' : '#EF4444');

          return (
            <G key={index}>
              {/* Connector line from previous bar */}
              {showConnectors && index > 0 && (
                <Line
                  x1={padding + (index - 1) * (barWidth + barSpacing) + barSpacing + barWidth}
                  y1={padding + chartHeight - normalizeValue(waterfallData[index - 1].end, minValue, maxValue, chartHeight)}
                  x2={x}
                  y2={startY}
                  stroke={connectorColor}
                  strokeWidth="2"
                />
              )}

              {/* Bar */}
              <Rect
                x={x}
                y={barY}
                width={barWidth}
                height={barHeight}
                fill={color}
                rx={2}
                ry={2}
              />

              {/* Label */}
              {showLabels && (
                <>
                  <SvgText
                    x={x + barWidth / 2}
                    y={barY - 5}
                    fontSize="10"
                    fill="#374151"
                    textAnchor="middle"
                  >
                    {formatNumber(item.value)}
                  </SvgText>
                  {item.label && (
                    <SvgText
                      x={x + barWidth / 2}
                      y={height - 5}
                      fontSize="10"
                      fill="#6B7280"
                      textAnchor="middle"
                    >
                      {item.label}
                    </SvgText>
                  )}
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

