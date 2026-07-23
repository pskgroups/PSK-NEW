import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Polygon, Circle, Text as SvgText, G, Line } from 'react-native-svg';
import { RadarChartProps, ChartDataPoint } from './types';
import { getColor, polarToCartesian, defaultColors } from './utils';

export const StandardRadarChart: React.FC<RadarChartProps> = ({
  data,
  width = 300,
  height = 300,
  padding = 40,
  showLabels = true,
  showGrid = true,
  colors = defaultColors,
  backgroundColor = 'transparent',
  categories,
  maxValue,
  gridLevels = 5,
}) => {
  const chartData = data as ChartDataPoint[];
  const centerX = width / 2;
  const centerY = height / 2;
  const radius = Math.min(width, height) / 2 - padding;
  const categoryCount = categories.length;
  const max = maxValue || Math.max(...chartData.map((d) => d.value), 0);

  // Calculate angles for each category
  const angleStep = 360 / categoryCount;
  const categoryAngles = categories.map((_, index) => index * angleStep);

  // Create grid circles
  const gridCircles = Array.from({ length: gridLevels }).map((_, level) => {
    const levelRadius = (radius / gridLevels) * (level + 1);
    return levelRadius;
  });

  // Create category points
  const categoryPoints = categoryAngles.map((angle) =>
    polarToCartesian(centerX, centerY, radius, angle)
  );

  // Create data polygon points
  const dataPoints = categoryAngles.map((angle, index) => {
    const value = chartData[index]?.value || 0;
    const normalizedRadius = (value / max) * radius;
    return polarToCartesian(centerX, centerY, normalizedRadius, angle);
  });

  const color = colors[0] || defaultColors[0];

  return (
    <View style={[styles.container, { width, height, backgroundColor }]}>
      <Svg width={width} height={height}>
        {/* Grid circles */}
        {showGrid &&
          gridCircles.map((levelRadius, level) => (
            <Circle
              key={level}
              cx={centerX}
              cy={centerY}
              r={levelRadius}
              fill="none"
              stroke="#E5E7EB"
              strokeWidth="1"
              strokeDasharray="4,4"
            />
          ))}

        {/* Grid lines (spokes) */}
        {showGrid &&
          categoryPoints.map((point, index) => (
            <Line
              key={index}
              x1={centerX}
              y1={centerY}
              x2={point.x}
              y2={point.y}
              stroke="#E5E7EB"
              strokeWidth="1"
            />
          ))}

        {/* Data polygon */}
        <Polygon
          points={dataPoints.map((p) => `${p.x},${p.y}`).join(' ')}
          fill={color}
          fillOpacity={0.3}
          stroke={color}
          strokeWidth={2}
        />

        {/* Data points */}
        {dataPoints.map((point, index) => (
          <Circle key={index} cx={point.x} cy={point.y} r={4} fill={color} />
        ))}

        {/* Category labels */}
        {showLabels &&
          categoryPoints.map((point, index) => {
            const labelRadius = radius + 20;
            const labelPoint = polarToCartesian(centerX, centerY, labelRadius, categoryAngles[index]);
            return (
              <SvgText
                key={index}
                x={labelPoint.x}
                y={labelPoint.y}
                fontSize="12"
                fill="#374151"
                textAnchor="middle"
                alignmentBaseline="middle"
              >
                {categories[index]}
              </SvgText>
            );
          })}
      </Svg>
    </View>
  );
};

export const MultiSeriesRadarChart: React.FC<RadarChartProps> = ({
  data,
  width = 300,
  height = 300,
  padding = 40,
  showLabels = true,
  showGrid = true,
  colors = defaultColors,
  backgroundColor = 'transparent',
  categories,
  maxValue,
  gridLevels = 5,
}) => {
  const multiData = data as any[];
  const centerX = width / 2;
  const centerY = height / 2;
  const radius = Math.min(width, height) / 2 - padding;
  const categoryCount = categories.length;
  const angleStep = 360 / categoryCount;

  // Determine number of series
  const seriesCount = Math.max(
    ...multiData.map((item) => (Array.isArray(item.values) ? item.values.length : 1))
  );

  // Calculate max value across all series
  const allValues = multiData.flatMap((item) =>
    Array.isArray(item.values) ? item.values : [item.value]
  );
  const max = maxValue || Math.max(...allValues, 0);

  const categoryAngles = categories.map((_, index) => index * angleStep);
  const categoryPoints = categoryAngles.map((angle) =>
    polarToCartesian(centerX, centerY, radius, angle)
  );

  const gridCircles = Array.from({ length: gridLevels }).map((_, level) => {
    const levelRadius = (radius / gridLevels) * (level + 1);
    return levelRadius;
  });

  return (
    <View style={[styles.container, { width, height, backgroundColor }]}>
      <Svg width={width} height={height}>
        {/* Grid circles */}
        {showGrid &&
          gridCircles.map((levelRadius, level) => (
            <Circle
              key={level}
              cx={centerX}
              cy={centerY}
              r={levelRadius}
              fill="none"
              stroke="#E5E7EB"
              strokeWidth="1"
              strokeDasharray="4,4"
            />
          ))}

        {/* Grid lines */}
        {showGrid &&
          categoryPoints.map((point, index) => (
            <Line
              key={index}
              x1={centerX}
              y1={centerY}
              x2={point.x}
              y2={point.y}
              stroke="#E5E7EB"
              strokeWidth="1"
            />
          ))}

        {/* Render each series */}
        {Array.from({ length: seriesCount }).map((_, seriesIndex) => {
          const dataPoints = categoryAngles.map((angle, catIndex) => {
            const item = multiData[catIndex];
            const values = Array.isArray(item?.values) ? item.values : [item?.value || 0];
            const value = values[seriesIndex] || 0;
            const normalizedRadius = (value / max) * radius;
            return polarToCartesian(centerX, centerY, normalizedRadius, angle);
          });

          const color = colors[seriesIndex] || getColor(seriesIndex, colors);

          return (
            <G key={seriesIndex}>
              <Polygon
                points={dataPoints.map((p) => `${p.x},${p.y}`).join(' ')}
                fill={color}
                fillOpacity={0.2}
                stroke={color}
                strokeWidth={2}
              />
              {dataPoints.map((point, index) => (
                <Circle key={index} cx={point.x} cy={point.y} r={4} fill={color} />
              ))}
            </G>
          );
        })}

        {/* Category labels */}
        {showLabels &&
          categoryPoints.map((point, index) => {
            const labelRadius = radius + 20;
            const labelPoint = polarToCartesian(centerX, centerY, labelRadius, categoryAngles[index]);
            return (
              <SvgText
                key={index}
                x={labelPoint.x}
                y={labelPoint.y}
                fontSize="12"
                fill="#374151"
                textAnchor="middle"
                alignmentBaseline="middle"
              >
                {categories[index]}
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

