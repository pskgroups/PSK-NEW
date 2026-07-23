import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Line, Rect, Text as SvgText, G, Circle } from 'react-native-svg';
import { BoxPlotProps } from './types';
import {
  calculateMaxValue,
  calculateMinValue,
  getColor,
  normalizeValue,
  formatNumber,
  defaultColors,
} from './utils';

export const BoxPlotChart: React.FC<BoxPlotProps> = ({
  data,
  width = 400,
  height = 200,
  padding = 20,
  colors = defaultColors,
}) => {
  const chartWidth = width - padding * 2;
  const chartHeight = height - padding * 2 - 30;

  const allValues = data.flatMap((d) => [d.min, d.max, d.q1, d.q3, d.median]);
  const maxValue = Math.max(...allValues);
  const minValue = Math.min(...allValues);
  const valueRange = maxValue - minValue || 1;

  const boxWidth = chartWidth / (data.length * 2);
  const boxSpacing = boxWidth;

  return (
    <View style={[styles.container, { width, height }]}>
      <Svg width={width} height={height}>
        {/* Grid lines */}
        {Array.from({ length: 5 }).map((_, i) => {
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

        {/* Box plots */}
        {data.map((item, index) => {
          const centerX = padding + index * (boxWidth + boxSpacing) + boxSpacing + boxWidth / 2;
          const boxLeftX = centerX - boxWidth / 2;
          const boxRightX = centerX + boxWidth / 2;

          const minY = padding + chartHeight - normalizeValue(item.min, minValue, maxValue, chartHeight);
          const maxY = padding + chartHeight - normalizeValue(item.max, minValue, maxValue, chartHeight);
          const q1Y = padding + chartHeight - normalizeValue(item.q1, minValue, maxValue, chartHeight);
          const q3Y = padding + chartHeight - normalizeValue(item.q3, minValue, maxValue, chartHeight);
          const medianY = padding + chartHeight - normalizeValue(item.median, minValue, maxValue, chartHeight);

          const color = colors[index] || getColor(index, colors);

          return (
            <G key={index}>
              {/* Whiskers (min-max lines) */}
              <Line
                x1={centerX}
                y1={minY}
                x2={centerX}
                y2={maxY}
                stroke={color}
                strokeWidth="1"
              />

              {/* Top whisker (max) */}
              <Line
                x1={boxLeftX}
                y1={maxY}
                x2={boxRightX}
                y2={maxY}
                stroke={color}
                strokeWidth="2"
              />

              {/* Bottom whisker (min) */}
              <Line
                x1={boxLeftX}
                y1={minY}
                x2={boxRightX}
                y2={minY}
                stroke={color}
                strokeWidth="2"
              />

              {/* Box (Q1 to Q3) */}
              <Rect
                x={boxLeftX}
                y={q3Y}
                width={boxWidth}
                height={q1Y - q3Y}
                fill={color}
                fillOpacity={0.3}
                stroke={color}
                strokeWidth="2"
              />

              {/* Median line */}
              <Line
                x1={boxLeftX}
                y1={medianY}
                x2={boxRightX}
                y2={medianY}
                stroke="#fff"
                strokeWidth="2"
              />

              {/* Outliers */}
              {item.outliers?.map((outlier, outlierIndex) => {
                const outlierY = padding + chartHeight - normalizeValue(outlier, minValue, maxValue, chartHeight);
                return (
                  <Circle
                    key={outlierIndex}
                    cx={centerX}
                    cy={outlierY}
                    r={3}
                    fill={color}
                    stroke="#fff"
                    strokeWidth="1"
                  />
                );
              })}

              {/* Label */}
              <SvgText
                x={centerX}
                y={height - 5}
                fontSize="10"
                fill="#6B7280"
                textAnchor="middle"
              >
                {item.label}
              </SvgText>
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

