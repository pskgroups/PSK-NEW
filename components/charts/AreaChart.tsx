import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { G, Line, Path, Text as SvgText } from 'react-native-svg';
import { ChartDataPoint, ChartProps } from './types';
import {
    calculateMaxValue,
    calculateMinValue,
    defaultColors,
    formatNumber,
    getColor,
    hexToRgba,
    normalizeValue
} from './utils';

export const StandardAreaChart: React.FC<ChartProps> = ({
  data,
  width = 300,
  height = 200,
  padding = 20,
  showLabels = true,
  showGrid = true,
  colors = defaultColors,
  backgroundColor = 'transparent',
}) => {
  const chartData = data as ChartDataPoint[];
  const chartWidth = width - padding * 2;
  const chartHeight = height - padding * 2 - (showLabels ? 30 : 0);
  const maxValue = calculateMaxValue(chartData);
  const minValue = calculateMinValue(chartData);

  const pointSpacing = chartWidth / (chartData.length - 1 || 1);
  const color = colors[0] || defaultColors[0];

  const points = chartData.map((item, index) => ({
    x: padding + index * pointSpacing,
    y: padding + chartHeight - normalizeValue(item.value, minValue, maxValue, chartHeight),
    value: item.value,
    label: item.label,
  }));

  const pathData = points.map((p, i) => (i === 0 ? `M ${p.x} ${p.y}` : `L ${p.x} ${p.y}`)).join(' ');
  const areaPath = `${pathData} L ${points[points.length - 1].x} ${padding + chartHeight} L ${points[0].x} ${padding + chartHeight} Z`;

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
        <Path d={areaPath} fill={hexToRgba(color, 0.3)} />

        {/* Top line */}
        <Path d={pathData} fill="none" stroke={color} strokeWidth={2} />

        {/* Labels */}
        {showLabels &&
          points.map((point, index) => {
            if (!point.label) return null;
            return (
              <SvgText
                key={index}
                x={point.x}
                y={height - 5}
                fontSize="10"
                fill="#6B7280"
                textAnchor="middle"
              >
                {point.label}
              </SvgText>
            );
          })}
      </Svg>
    </View>
  );
};

export const StackedAreaChart: React.FC<ChartProps> = ({
  data,
  width = 300,
  height = 200,
  padding = 20,
  showLabels = true,
  showGrid = true,
  colors = defaultColors,
  backgroundColor = 'transparent',
}) => {
  const multiData = data as any[];
  const chartWidth = width - padding * 2;
  const chartHeight = height - padding * 2 - (showLabels ? 30 : 0);

  const seriesCount = Math.max(
    ...multiData.map((item) => (Array.isArray(item.values) ? item.values.length : 1))
  );

  const pointSpacing = chartWidth / (multiData.length - 1 || 1);
  const maxValue = Math.max(
    ...multiData.map((item) =>
      Array.isArray(item.values) ? item.values.reduce((a: number, b: number) => a + b, 0) : item.value
    )
  );

  // Build stacked paths from bottom to top
  const stackedPaths: string[] = [];
  const stackedPoints: { x: number; y: number }[][] = [];

  for (let seriesIndex = 0; seriesIndex < seriesCount; seriesIndex++) {
    const points: { x: number; y: number; cumulative: number }[] = [];

    multiData.forEach((item, index) => {
      const values = Array.isArray(item.values) ? item.values : [item.value];
      let cumulative = 0;

      // Sum all previous series
      for (let i = 0; i < seriesIndex; i++) {
        cumulative += values[i] || 0;
      }

      // Add current series value
      const currentValue = values[seriesIndex] || 0;
      cumulative += currentValue;

      points.push({
        x: padding + index * pointSpacing,
        y: padding + chartHeight - normalizeValue(cumulative, 0, maxValue, chartHeight),
        cumulative,
      });
    });

    stackedPoints.push(points.map((p) => ({ x: p.x, y: p.y })));

    // Create path for this series
    const topPath = points.map((p, i) => (i === 0 ? `M ${p.x} ${p.y}` : `L ${p.x} ${p.y}`)).join(' ');

    // Get bottom path (previous series or baseline)
    let bottomPath = '';
    if (seriesIndex === 0) {
      bottomPath = `L ${points[points.length - 1].x} ${padding + chartHeight} L ${points[0].x} ${padding + chartHeight}`;
    } else {
      const prevPoints = stackedPoints[seriesIndex - 1];
      bottomPath = prevPoints
        .slice()
        .reverse()
        .map((p, i) => (i === 0 ? `L ${p.x} ${p.y}` : `L ${p.x} ${p.y}`))
        .join(' ');
    }

    stackedPaths.push(`${topPath} ${bottomPath} Z`);
  }

  return (
    <View style={[styles.container, { width, height, backgroundColor }]}>
      <Svg width={width} height={height}>
        {/* Grid lines */}
        {showGrid &&
          Array.from({ length: 5 }).map((_, i) => {
            const y = padding + (chartHeight / 5) * i;
            const value = maxValue - (maxValue / 5) * i;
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

        {/* Render stacked areas from bottom to top */}
        {stackedPaths.map((path, seriesIndex) => {
          const color = colors[seriesIndex] || getColor(seriesIndex, colors);
          return (
            <Path
              key={seriesIndex}
              d={path}
              fill={hexToRgba(color, 0.6)}
              stroke={color}
              strokeWidth={1}
            />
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

export const StackedArea100Chart: React.FC<ChartProps> = ({
  data,
  width = 300,
  height = 200,
  padding = 20,
  showLabels = true,
  showGrid = true,
  colors = defaultColors,
  backgroundColor = 'transparent',
}) => {
  const multiData = data as any[];
  const chartWidth = width - padding * 2;
  const chartHeight = height - padding * 2 - (showLabels ? 30 : 0);

  const seriesCount = Math.max(
    ...multiData.map((item) => (Array.isArray(item.values) ? item.values.length : 1))
  );

  const pointSpacing = chartWidth / (multiData.length - 1 || 1);

  // Normalize all values to percentages
  const normalizedData = multiData.map((item) => {
    const values = Array.isArray(item.values) ? item.values : [item.value];
    const total = values.reduce((a: number, b: number) => a + b, 0);
    return {
      ...item,
      normalizedValues: total > 0 ? values.map((v: number) => (v / total) * 100) : values,
    };
  });

  const stackedPaths: string[] = [];
  const stackedPoints: { x: number; y: number }[][] = [];

  for (let seriesIndex = 0; seriesIndex < seriesCount; seriesIndex++) {
    const points: { x: number; y: number }[] = [];

    normalizedData.forEach((item, index) => {
      let cumulative = 0;

      for (let i = 0; i < seriesIndex; i++) {
        cumulative += item.normalizedValues[i] || 0;
      }

      cumulative += item.normalizedValues[seriesIndex] || 0;

      points.push({
        x: padding + index * pointSpacing,
        y: padding + chartHeight - normalizeValue(cumulative, 0, 100, chartHeight),
      });
    });

    stackedPoints.push(points);

    const topPath = points.map((p, i) => (i === 0 ? `M ${p.x} ${p.y}` : `L ${p.x} ${p.y}`)).join(' ');

    let bottomPath = '';
    if (seriesIndex === 0) {
      bottomPath = `L ${points[points.length - 1].x} ${padding + chartHeight} L ${points[0].x} ${padding + chartHeight}`;
    } else {
      const prevPoints = stackedPoints[seriesIndex - 1];
      bottomPath = prevPoints
        .slice()
        .reverse()
        .map((p, i) => (i === 0 ? `L ${p.x} ${p.y}` : `L ${p.x} ${p.y}`))
        .join(' ');
    }

    stackedPaths.push(`${topPath} ${bottomPath} Z`);
  }

  return (
    <View style={[styles.container, { width, height, backgroundColor }]}>
      <Svg width={width} height={height}>
        {/* Grid lines (0-100%) */}
        {showGrid &&
          Array.from({ length: 5 }).map((_, i) => {
            const y = padding + (chartHeight / 5) * i;
            const value = 100 - (100 / 5) * i;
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
                  {value}%
                </SvgText>
              </G>
            );
          })}

        {/* Render stacked areas */}
        {stackedPaths.map((path, seriesIndex) => {
          const color = colors[seriesIndex] || getColor(seriesIndex, colors);
          return (
            <Path
              key={seriesIndex}
              d={path}
              fill={hexToRgba(color, 0.6)}
              stroke={color}
              strokeWidth={1}
            />
          );
        })}

        {/* Labels */}
        {showLabels &&
          normalizedData.map((item, index) => {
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

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});

