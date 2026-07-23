import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Rect, Text as SvgText, G, Line, Polygon } from 'react-native-svg';
import { ColumnChartProps, ChartDataPoint } from './types';
import {
  calculateMaxValue,
  getColor,
  normalizeValue,
  formatNumber,
  defaultColors,
} from './utils';

export const VerticalColumnChart: React.FC<ColumnChartProps> = ({
  data,
  width = 300,
  height = 200,
  padding = 20,
  showLabels = true,
  showGrid = true,
  colors = defaultColors,
  backgroundColor = 'transparent',
  columnWidth,
  columnSpacing = 10,
  borderRadius = 4,
  stacked = false,
  grouped = false,
}) => {
  const chartWidth = width - padding * 2;
  const chartHeight = height - padding * 2 - (showLabels ? 30 : 0);
  const maxValue = calculateMaxValue(data as ChartDataPoint[]);
  const columnCount = data.length;
  const availableWidth = chartWidth - (columnCount - 1) * columnSpacing;
  const calculatedColumnWidth = columnWidth || availableWidth / columnCount;

  const gridLines = 5;
  const gridStep = maxValue / gridLines;

  return (
    <View style={[styles.container, { width, height, backgroundColor }]}>
      <Svg width={width} height={height}>
        {/* Grid lines */}
        {showGrid &&
          Array.from({ length: gridLines + 1 }).map((_, i) => {
            const y = padding + (chartHeight / gridLines) * i;
            const value = maxValue - gridStep * i;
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

        {/* Columns */}
        {(data as ChartDataPoint[]).map((item, index) => {
          const columnHeight = normalizeValue(item.value, 0, maxValue, chartHeight);
          const x = padding + index * (calculatedColumnWidth + columnSpacing);
          const y = padding + chartHeight - columnHeight;
          const color = item.color || getColor(index, colors);

          return (
            <G key={index}>
              <Rect
                x={x}
                y={y}
                width={calculatedColumnWidth}
                height={columnHeight}
                fill={color}
                rx={borderRadius}
                ry={borderRadius}
              />
              {showLabels && (
                <>
                  <SvgText
                    x={x + calculatedColumnWidth / 2}
                    y={y - 5}
                    fontSize="10"
                    fill="#374151"
                    textAnchor="middle"
                  >
                    {formatNumber(item.value)}
                  </SvgText>
                  {item.label && (
                    <SvgText
                      x={x + calculatedColumnWidth / 2}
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

export const StackedColumnChart: React.FC<ColumnChartProps> = ({
  data,
  width = 300,
  height = 200,
  padding = 20,
  showLabels = true,
  showGrid = true,
  colors = defaultColors,
  backgroundColor = 'transparent',
  columnWidth,
  columnSpacing = 10,
  borderRadius = 4,
}) => {
  const multiData = data as any[];
  const chartWidth = width - padding * 2;
  const chartHeight = height - padding * 2 - (showLabels ? 30 : 0);
  const columnCount = multiData.length;
  const availableWidth = chartWidth - (columnCount - 1) * columnSpacing;
  const calculatedColumnWidth = columnWidth || availableWidth / columnCount;

  const maxTotal = Math.max(
    ...multiData.map((item) =>
      Array.isArray(item.values) ? item.values.reduce((a: number, b: number) => a + b, 0) : item.value
    )
  );

  return (
    <View style={[styles.container, { width, height, backgroundColor }]}>
      <Svg width={width} height={height}>
        {showGrid &&
          Array.from({ length: 5 }).map((_, i) => {
            const y = padding + (chartHeight / 5) * i;
            return (
              <Line
                key={i}
                x1={padding}
                y1={y}
                x2={width - padding}
                y2={y}
                stroke="#E5E7EB"
                strokeWidth="1"
                strokeDasharray="4,4"
              />
            );
          })}

        {multiData.map((item, index) => {
          const values = Array.isArray(item.values) ? item.values : [item.value];
          const total = values.reduce((a: number, b: number) => a + b, 0);
          const totalHeight = normalizeValue(total, 0, maxTotal, chartHeight);
          const x = padding + index * (calculatedColumnWidth + columnSpacing);
          let currentY = padding + chartHeight - totalHeight;

          return (
            <G key={index}>
              {values.map((value: number, seriesIndex: number) => {
                const segmentHeight = normalizeValue(value, 0, maxTotal, chartHeight);
                const color = (item.colors && item.colors[seriesIndex]) || getColor(seriesIndex, colors);
                return (
                  <Rect
                    key={seriesIndex}
                    x={x}
                    y={currentY}
                    width={calculatedColumnWidth}
                    height={segmentHeight}
                    fill={color}
                    rx={borderRadius}
                    ry={borderRadius}
                  />
                );
              })}
              {showLabels && item.label && (
                <SvgText
                  x={x + calculatedColumnWidth / 2}
                  y={height - 5}
                  fontSize="10"
                  fill="#6B7280"
                  textAnchor="middle"
                >
                  {item.label}
                </SvgText>
              )}
            </G>
          );
        })}
      </Svg>
    </View>
  );
};

export const GroupedColumnChart: React.FC<ColumnChartProps> = ({
  data,
  width = 300,
  height = 200,
  padding = 20,
  showLabels = true,
  showGrid = true,
  colors = defaultColors,
  backgroundColor = 'transparent',
  columnSpacing = 10,
  borderRadius = 4,
}) => {
  const multiData = data as any[];
  const chartWidth = width - padding * 2;
  const chartHeight = height - padding * 2 - (showLabels ? 30 : 0);
  const columnCount = multiData.length;
  const groupSpacing = 20;
  const availableWidth = chartWidth - (columnCount - 1) * groupSpacing;
  const groupWidth = availableWidth / columnCount;

  const seriesCount = Math.max(
    ...multiData.map((item) => (Array.isArray(item.values) ? item.values.length : 1))
  );
  const singleColumnWidth = (groupWidth - (seriesCount - 1) * columnSpacing) / seriesCount;
  const maxValue = Math.max(
    ...multiData.flatMap((item) =>
      Array.isArray(item.values) ? item.values : [item.value]
    )
  );

  return (
    <View style={[styles.container, { width, height, backgroundColor }]}>
      <Svg width={width} height={height}>
        {showGrid &&
          Array.from({ length: 5 }).map((_, i) => {
            const y = padding + (chartHeight / 5) * i;
            return (
              <Line
                key={i}
                x1={padding}
                y1={y}
                x2={width - padding}
                y2={y}
                stroke="#E5E7EB"
                strokeWidth="1"
                strokeDasharray="4,4"
              />
            );
          })}

        {multiData.map((item, groupIndex) => {
          const values = Array.isArray(item.values) ? item.values : [item.value];
          const groupX = padding + groupIndex * (groupWidth + groupSpacing);

          return (
            <G key={groupIndex}>
              {values.map((value: number, seriesIndex: number) => {
                const columnHeight = normalizeValue(value, 0, maxValue, chartHeight);
                const columnX = groupX + seriesIndex * (singleColumnWidth + columnSpacing);
                const columnY = padding + chartHeight - columnHeight;
                const color = (item.colors && item.colors[seriesIndex]) || getColor(seriesIndex, colors);

                return (
                  <Rect
                    key={seriesIndex}
                    x={columnX}
                    y={columnY}
                    width={singleColumnWidth}
                    height={columnHeight}
                    fill={color}
                    rx={borderRadius}
                    ry={borderRadius}
                  />
                );
              })}
              {showLabels && item.label && (
                <SvgText
                  x={groupX + groupWidth / 2}
                  y={height - 5}
                  fontSize="10"
                  fill="#6B7280"
                  textAnchor="middle"
                >
                  {item.label}
                </SvgText>
              )}
            </G>
          );
        })}
      </Svg>
    </View>
  );
};

export const Column3DChart: React.FC<ColumnChartProps> = ({
  data,
  width = 300,
  height = 200,
  padding = 20,
  showLabels = true,
  showGrid = true,
  colors = defaultColors,
  backgroundColor = 'transparent',
  columnWidth,
  columnSpacing = 10,
  borderRadius = 4,
}) => {
  const chartWidth = width - padding * 2;
  const chartHeight = height - padding * 2 - (showLabels ? 30 : 0);
  const maxValue = calculateMaxValue(data as ChartDataPoint[]);
  const columnCount = data.length;
  const availableWidth = chartWidth - (columnCount - 1) * columnSpacing;
  const calculatedColumnWidth = columnWidth || availableWidth / columnCount;
  const depth = 8; // 3D depth offset

  return (
    <View style={[styles.container, { width, height, backgroundColor }]}>
      <Svg width={width} height={height}>
        {showGrid &&
          Array.from({ length: 5 }).map((_, i) => {
            const y = padding + (chartHeight / 5) * i;
            return (
              <Line
                key={i}
                x1={padding}
                y1={y}
                x2={width - padding}
                y2={y}
                stroke="#E5E7EB"
                strokeWidth="1"
                strokeDasharray="4,4"
              />
            );
          })}

        {(data as ChartDataPoint[]).map((item, index) => {
          const columnHeight = normalizeValue(item.value, 0, maxValue, chartHeight);
          const x = padding + index * (calculatedColumnWidth + columnSpacing);
          const y = padding + chartHeight - columnHeight;
          const color = item.color || getColor(index, colors);
          const darkerColor = color + 'CC'; // Add transparency for depth

          // Front face
          const frontFace = (
            <Rect
              key={`front-${index}`}
              x={x}
              y={y}
              width={calculatedColumnWidth}
              height={columnHeight}
              fill={color}
              rx={borderRadius}
              ry={borderRadius}
            />
          );

          // Top face (3D effect)
          const topFace = (
            <Polygon
              key={`top-${index}`}
              points={`${x},${y} ${x + depth},${y - depth} ${x + calculatedColumnWidth + depth},${y - depth} ${x + calculatedColumnWidth},${y}`}
              fill={darkerColor}
            />
          );

          // Right face (3D effect)
          const rightFace = (
            <Polygon
              key={`right-${index}`}
              points={`${x + calculatedColumnWidth},${y} ${x + calculatedColumnWidth + depth},${y - depth} ${x + calculatedColumnWidth + depth},${y + columnHeight - depth} ${x + calculatedColumnWidth},${y + columnHeight}`}
              fill={darkerColor}
            />
          );

          return (
            <G key={index}>
              {rightFace}
              {topFace}
              {frontFace}
              {showLabels && (
                <>
                  <SvgText
                    x={x + calculatedColumnWidth / 2}
                    y={y - 5}
                    fontSize="10"
                    fill="#374151"
                    textAnchor="middle"
                  >
                    {formatNumber(item.value)}
                  </SvgText>
                  {item.label && (
                    <SvgText
                      x={x + calculatedColumnWidth / 2}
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

