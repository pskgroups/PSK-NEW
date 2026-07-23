import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, G, Line, Polygon, Text as SvgText } from 'react-native-svg';
import { ChartDataPoint, PolarChartProps } from './types';
import { defaultColors, polarToCartesian } from './utils';

export const PolarChart: React.FC<PolarChartProps> = ({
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
}) => {
  const chartData = data as ChartDataPoint[];
  const centerX = width / 2;
  const centerY = height / 2;
  const radius = Math.min(width, height) / 2 - padding;
  const categoryCount = categories.length;
  const angleStep = 360 / categoryCount;

  const max = maxValue || Math.max(...chartData.map((d) => d.value), 0);

  // Create grid circles
  const gridLevels = 5;
  const gridCircles = Array.from({ length: gridLevels }).map((_, level) => {
    const levelRadius = (radius / gridLevels) * (level + 1);
    return { radius: levelRadius, value: (max / gridLevels) * (level + 1) };
  });

  // Calculate angles for each category
  const categoryAngles = categories.map((_, index) => index * angleStep);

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
          gridCircles.map((level, levelIndex) => (
            <Circle
              key={levelIndex}
              cx={centerX}
              cy={centerY}
              r={level.radius}
              fill="none"
              stroke="#E5E7EB"
              strokeWidth="1"
              strokeDasharray="4,4"
            />
          ))}

        {/* Grid lines (spokes) */}
        {showGrid &&
          categoryAngles.map((angle, index) => {
            const point = polarToCartesian(centerX, centerY, radius, angle);
            return (
              <Line
                key={index}
                x1={centerX}
                y1={centerY}
                x2={point.x}
                y2={point.y}
                stroke="#E5E7EB"
                strokeWidth="1"
              />
            );
          })}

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
          categoryAngles.map((angle, index) => {
            const labelRadius = radius + 20;
            const labelPoint = polarToCartesian(centerX, centerY, labelRadius, angle);
            return (
              <G key={index}>
                <SvgText
                  x={labelPoint.x}
                  y={labelPoint.y}
                  fontSize="12"
                  fill="#374151"
                  textAnchor="middle"
                  alignmentBaseline="middle"
                >
                  {categories[index]}
                </SvgText>
                <SvgText
                  x={labelPoint.x}
                  y={labelPoint.y + 15}
                  fontSize="10"
                  fill="#6B7280"
                  textAnchor="middle"
                  alignmentBaseline="middle"
                >
                  {chartData[index]?.value || 0}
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

