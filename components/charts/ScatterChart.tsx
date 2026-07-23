import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Text as SvgText, G, Line } from 'react-native-svg';
import { ScatterChartProps } from './types';
import {
  calculateMaxValue,
  calculateMinValue,
  getColor,
  normalizeValue,
  formatNumber,
  defaultColors,
} from './utils';

export const StandardScatterChart: React.FC<ScatterChartProps> = ({
  data,
  width = 300,
  height = 200,
  padding = 20,
  showLabels = true,
  showGrid = true,
  colors = defaultColors,
  backgroundColor = 'transparent',
  xKey,
  yKey,
  pointRadius = 5,
}) => {
  const chartWidth = width - padding * 2 - (showLabels ? 40 : 0);
  const chartHeight = height - padding * 2 - (showLabels ? 30 : 0);

  const xValues = data.map((item: any) => item[xKey] || 0);
  const yValues = data.map((item: any) => item[yKey] || 0);

  const minX = Math.min(...xValues);
  const maxX = Math.max(...xValues);
  const minY = Math.min(...yValues);
  const maxY = Math.max(...yValues);

  const xRange = maxX - minX || 1;
  const yRange = maxY - minY || 1;

  return (
    <View style={[styles.container, { width, height, backgroundColor }]}>
      <Svg width={width} height={height}>
        {/* Grid lines */}
        {showGrid && (
          <>
            {/* Vertical grid lines */}
            {Array.from({ length: 5 }).map((_, i) => {
              const x = padding + (showLabels ? 40 : 0) + (chartWidth / 5) * i;
              const value = minX + (xRange / 5) * i;
              return (
                <G key={`v-${i}`}>
                  <Line
                    x1={x}
                    y1={padding}
                    x2={x}
                    y2={height - padding}
                    stroke="#E5E7EB"
                    strokeWidth="1"
                    strokeDasharray="4,4"
                  />
                  {showLabels && (
                    <SvgText
                      x={x}
                      y={height - padding + 15}
                      fontSize="10"
                      fill="#6B7280"
                      textAnchor="middle"
                    >
                      {formatNumber(value)}
                    </SvgText>
                  )}
                </G>
              );
            })}

            {/* Horizontal grid lines */}
            {Array.from({ length: 5 }).map((_, i) => {
              const y = padding + (chartHeight / 5) * i;
              const value = maxY - (yRange / 5) * i;
              return (
                <G key={`h-${i}`}>
                  <Line
                    x1={padding + (showLabels ? 40 : 0)}
                    y1={y}
                    x2={width - padding}
                    y2={y}
                    stroke="#E5E7EB"
                    strokeWidth="1"
                    strokeDasharray="4,4"
                  />
                  {showLabels && (
                    <SvgText
                      x={padding + (showLabels ? 35 : 0)}
                      y={y + 4}
                      fontSize="10"
                      fill="#6B7280"
                      textAnchor="end"
                    >
                      {formatNumber(value)}
                    </SvgText>
                  )}
                </G>
              );
            })}
          </>
        )}

        {/* Scatter points */}
        {data.map((item: any, index) => {
          const x = item[xKey] || 0;
          const y = item[yKey] || 0;

          const pointX = padding + (showLabels ? 40 : 0) + normalizeValue(x, minX, maxX, chartWidth);
          const pointY = padding + chartHeight - normalizeValue(y, minY, maxY, chartHeight);

          const color = item.color || getColor(index, colors);

          return (
            <Circle
              key={index}
              cx={pointX}
              cy={pointY}
              r={pointRadius}
              fill={color}
              stroke="#fff"
              strokeWidth={1}
            />
          );
        })}
      </Svg>
    </View>
  );
};

export const BubbleChart: React.FC<ScatterChartProps> = ({
  data,
  width = 300,
  height = 200,
  padding = 20,
  showLabels = true,
  showGrid = true,
  colors = defaultColors,
  backgroundColor = 'transparent',
  xKey,
  yKey,
  sizeKey = 'size',
  pointRadius,
}) => {
  const chartWidth = width - padding * 2 - (showLabels ? 40 : 0);
  const chartHeight = height - padding * 2 - (showLabels ? 30 : 0);

  const xValues = data.map((item: any) => item[xKey] || 0);
  const yValues = data.map((item: any) => item[yKey] || 0);
  const sizeValues = data.map((item: any) => item[sizeKey] || 10);

  const minX = Math.min(...xValues);
  const maxX = Math.max(...xValues);
  const minY = Math.min(...yValues);
  const maxY = Math.max(...yValues);
  const minSize = Math.min(...sizeValues);
  const maxSize = Math.max(...sizeValues);

  const xRange = maxX - minX || 1;
  const yRange = maxY - minY || 1;
  const sizeRange = maxSize - minSize || 1;

  // Normalize bubble sizes (min 5, max 30)
  const minBubbleSize = 5;
  const maxBubbleSize = 30;

  return (
    <View style={[styles.container, { width, height, backgroundColor }]}>
      <Svg width={width} height={height}>
        {/* Grid lines */}
        {showGrid && (
          <>
            {Array.from({ length: 5 }).map((_, i) => {
              const x = padding + (showLabels ? 40 : 0) + (chartWidth / 5) * i;
              return (
                <Line
                  key={`v-${i}`}
                  x1={x}
                  y1={padding}
                  x2={x}
                  y2={height - padding}
                  stroke="#E5E7EB"
                  strokeWidth="1"
                  strokeDasharray="4,4"
                />
              );
            })}

            {Array.from({ length: 5 }).map((_, i) => {
              const y = padding + (chartHeight / 5) * i;
              return (
                <Line
                  key={`h-${i}`}
                  x1={padding + (showLabels ? 40 : 0)}
                  y1={y}
                  x2={width - padding}
                  y2={y}
                  stroke="#E5E7EB"
                  strokeWidth="1"
                  strokeDasharray="4,4"
                />
              );
            })}
          </>
        )}

        {/* Bubble points */}
        {data.map((item: any, index) => {
          const x = item[xKey] || 0;
          const y = item[yKey] || 0;
          const size = item[sizeKey] || 10;

          const pointX = padding + (showLabels ? 40 : 0) + normalizeValue(x, minX, maxX, chartWidth);
          const pointY = padding + chartHeight - normalizeValue(y, minY, maxY, chartHeight);

          // Calculate bubble radius based on size value
          const bubbleRadius =
            minBubbleSize + ((size - minSize) / sizeRange) * (maxBubbleSize - minBubbleSize);

          const color = item.color || getColor(index, colors);

          return (
            <Circle
              key={index}
              cx={pointX}
              cy={pointY}
              r={bubbleRadius}
              fill={color}
              stroke="#fff"
              strokeWidth={2}
              opacity={0.7}
            />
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

