import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, G, Line, Path, Text as SvgText } from 'react-native-svg';
import { ChartDataPoint, LineChartProps } from './types';
import {
    calculateMaxValue,
    calculateMinValue,
    createSmoothPath,
    defaultColors,
    formatNumber,
    getColor,
    hexToRgba,
    normalizeValue,
} from './utils';

export const SingleLineChart: React.FC<LineChartProps> = ({
  data,
  width = 300,
  height = 200,
  padding = 20,
  showLabels = true,
  showGrid = true,
  colors = defaultColors,
  backgroundColor = 'transparent',
  smooth = false,
  showArea = false,
  lineWidth = 2,
  showPoints = true,
  pointRadius = 4,
}) => {
  const chartData = data as ChartDataPoint[];
  const chartWidth = width - padding * 2;
  const chartHeight = height - padding * 2 - (showLabels ? 30 : 0);
  const maxValue = calculateMaxValue(chartData);
  const minValue = calculateMinValue(chartData);
  const valueRange = maxValue - minValue || 1;

  const pointSpacing = chartWidth / (chartData.length - 1 || 1);
  const color = colors[0] || defaultColors[0];

  const points = chartData.map((item, index) => ({
    x: padding + index * pointSpacing,
    y: padding + chartHeight - normalizeValue(item.value, minValue, maxValue, chartHeight),
    value: item.value,
    label: item.label,
  }));

  const pathData = smooth
    ? createSmoothPath(points.map((p) => ({ x: p.x, y: p.y })))
    : points.map((p, i) => (i === 0 ? `M ${p.x} ${p.y}` : `L ${p.x} ${p.y}`)).join(' ');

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

        {/* Area fill */}
        {showArea && (
          <Path
            d={`${pathData} L ${points[points.length - 1].x} ${padding + chartHeight} L ${points[0].x} ${padding + chartHeight} Z`}
            fill={hexToRgba(color, 0.2)}
          />
        )}

        {/* Line */}
        <Path d={pathData} fill="none" stroke={color} strokeWidth={lineWidth} />

        {/* Points */}
        {showPoints &&
          points.map((point, index) => (
            <G key={index}>
              <Circle cx={point.x} cy={point.y} r={pointRadius} fill={color} />
              {showLabels && point.label && (
                <SvgText
                  x={point.x}
                  y={height - 5}
                  fontSize="10"
                  fill="#6B7280"
                  textAnchor="middle"
                >
                  {point.label}
                </SvgText>
              )}
            </G>
          ))}
      </Svg>
    </View>
  );
};

export const MultiLineChart: React.FC<LineChartProps> = ({
  data,
  width = 300,
  height = 200,
  padding = 20,
  showLabels = true,
  showGrid = true,
  colors = defaultColors,
  backgroundColor = 'transparent',
  smooth = false,
  showArea = false,
  lineWidth = 2,
  showPoints = true,
  pointRadius = 4,
  lineDashArrays,
  yAxisFormatter,
}) => {
  const multiData = data as any[];
  const chartWidth = width - padding * 2;
  const chartHeight = height - padding * 2 - (showLabels ? 30 : 0);

  // Determine number of series
  const seriesCount = Math.max(
    ...multiData.map((item) => (Array.isArray(item.values) ? item.values.length : 1))
  );

  // Calculate max and min across all series
  const allValues = multiData.flatMap((item) =>
    Array.isArray(item.values) ? item.values : [item.value]
  );
  const maxValue = Math.max(...allValues);
  const minValue = Math.min(...allValues);
  const valueRange = maxValue - minValue || 1;

  const pointSpacing = chartWidth / (multiData.length - 1 || 1);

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
                  {yAxisFormatter ? yAxisFormatter(value) : formatNumber(value)}
                </SvgText>
              </G>
            );
          })}

        {/* Render each series */}
        {Array.from({ length: seriesCount }).map((_, seriesIndex) => {
          const seriesPoints = multiData.map((item, index) => {
            const values = Array.isArray(item.values) ? item.values : [item.value];
            const value = values[seriesIndex] || 0;
            return {
              x: padding + index * pointSpacing,
              y: padding + chartHeight - normalizeValue(value, minValue, maxValue, chartHeight),
              value,
              label: item.label,
            };
          });

          const pathData = smooth
            ? createSmoothPath(seriesPoints.map((p) => ({ x: p.x, y: p.y })))
            : seriesPoints.map((p, i) => (i === 0 ? `M ${p.x} ${p.y}` : `L ${p.x} ${p.y}`)).join(' ');

          const color = colors[seriesIndex] || getColor(seriesIndex, colors);
          const dashArray = lineDashArrays && lineDashArrays[seriesIndex];
          const pathProps: Record<string, unknown> = { d: pathData, fill: 'none', stroke: color, strokeWidth: lineWidth };
          if (dashArray != null) {
            pathProps.strokeDasharray = Array.isArray(dashArray) ? dashArray.join(',') : dashArray;
          }

          return (
            <G key={seriesIndex}>
              {/* Area fill */}
              {showArea && (
                <Path
                  d={`${pathData} L ${seriesPoints[seriesPoints.length - 1].x} ${padding + chartHeight} L ${seriesPoints[0].x} ${padding + chartHeight} Z`}
                  fill={hexToRgba(color, 0.2)}
                />
              )}

              {/* Line */}
              <Path {...pathProps} />

              {/* Points */}
              {showPoints &&
                seriesPoints.map((point, index) => (
                  <Circle
                    key={index}
                    cx={point.x}
                    cy={point.y}
                    r={pointRadius}
                    fill={color}
                  />
                ))}
            </G>
          );
        })}

        {/* Labels */}
        {showLabels &&
          multiData.map((item, index) => {
            if (!item.label) return null;
            const x = padding + index * pointSpacing;
            return (
              <SvgText
                key={index}
                x={x}
                y={height - 5}
                fontSize="10"
                fill="#6B7280"
                textAnchor="middle"
              >
                {item.label}
              </SvgText>
            );
          })}
      </Svg>
    </View>
  );
};

export const SmoothLineChart: React.FC<LineChartProps> = ({
  data,
  width = 300,
  height = 200,
  padding = 20,
  showLabels = true,
  showGrid = true,
  colors = defaultColors,
  backgroundColor = 'transparent',
  showArea = false,
  lineWidth = 2,
  showPoints = true,
  pointRadius = 4,
}) => {
  return (
    <SingleLineChart
      data={data}
      width={width}
      height={height}
      padding={padding}
      showLabels={showLabels}
      showGrid={showGrid}
      colors={colors}
      backgroundColor={backgroundColor}
      smooth={true}
      showArea={showArea}
      lineWidth={lineWidth}
      showPoints={showPoints}
      pointRadius={pointRadius}
    />
  );
};

export const AreaLineChart: React.FC<LineChartProps> = ({
  data,
  width = 300,
  height = 200,
  padding = 20,
  showLabels = true,
  showGrid = true,
  colors = defaultColors,
  backgroundColor = 'transparent',
  smooth = false,
  lineWidth = 2,
  showPoints = true,
  pointRadius = 4,
}) => {
  return (
    <SingleLineChart
      data={data}
      width={width}
      height={height}
      padding={padding}
      showLabels={showLabels}
      showGrid={showGrid}
      colors={colors}
      backgroundColor={backgroundColor}
      smooth={smooth}
      showArea={true}
      lineWidth={lineWidth}
      showPoints={showPoints}
      pointRadius={pointRadius}
    />
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});

