import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Rect, Path, Circle, Text as SvgText, G, Line } from 'react-native-svg';
import { CombinationChartProps, ChartDataPoint } from './types';
import {
  calculateMaxValue,
  calculateMinValue,
  normalizeValue,
  formatNumber,
  createSmoothPath,
  defaultColors,
} from './utils';

export const CombinationChart: React.FC<CombinationChartProps> = ({
  primaryData,
  secondaryData,
  width = 400,
  height = 200,
  padding = 20,
  showLabels = true,
  showGrid = true,
  primaryType = 'bar',
  secondaryType = 'line',
  primaryColor = '#3B82F6',
  secondaryColor = '#10B981',
  backgroundColor = 'transparent',
}) => {
  const chartWidth = width - padding * 2;
  const chartHeight = height - padding * 2 - (showLabels ? 30 : 0);

  // Calculate scales for both datasets
  const primaryMax = calculateMaxValue(primaryData);
  const primaryMin = calculateMinValue(primaryData);
  const secondaryMax = calculateMaxValue(secondaryData);
  const secondaryMin = calculateMinValue(secondaryData);

  const primaryRange = primaryMax - primaryMin || 1;
  const secondaryRange = secondaryMax - secondaryMin || 1;

  const pointCount = Math.max(primaryData.length, secondaryData.length);
  const pointSpacing = chartWidth / (pointCount - 1 || 1);

  // Create secondary Y-axis scale (right side)
  const secondaryScale = chartHeight / secondaryRange;

  return (
    <View style={[styles.container, { width, height, backgroundColor }]}>
      <Svg width={width} height={height}>
        {/* Grid lines */}
        {showGrid &&
          Array.from({ length: 5 }).map((_, i) => {
            const y = padding + (chartHeight / 5) * i;
            const primaryValue = primaryMax - (primaryRange / 5) * i;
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
                  {formatNumber(primaryValue)}
                </SvgText>
                <SvgText
                  x={width - padding + 5}
                  y={y + 4}
                  fontSize="10"
                  fill="#6B7280"
                  textAnchor="start"
                >
                  {formatNumber(secondaryMax - (secondaryRange / 5) * i)}
                </SvgText>
              </G>
            );
          })}

        {/* Primary series (bars/columns) */}
        {primaryType === 'bar' || primaryType === 'column' ? (
          primaryData.map((item, index) => {
            const barHeight = normalizeValue(item.value, primaryMin, primaryMax, chartHeight);
            const x = padding + index * pointSpacing;
            const barWidth = pointSpacing * 0.6;
            const barX = x - barWidth / 2;
            const barY = padding + chartHeight - barHeight;

            return (
              <Rect
                key={index}
                x={barX}
                y={barY}
                width={barWidth}
                height={barHeight}
                fill={primaryColor}
                opacity={0.7}
                rx={2}
                ry={2}
              />
            );
          })
        ) : null}

        {/* Secondary series (line) */}
        {secondaryType === 'line' && (
          <>
            {(() => {
              const linePoints = secondaryData.map((item, index) => ({
                x: padding + index * pointSpacing,
                y: padding + chartHeight - normalizeValue(item.value, secondaryMin, secondaryMax, chartHeight),
              }));

              const pathData = createSmoothPath(linePoints, 0.5);

              return (
                <>
                  <Path
                    d={pathData}
                    fill="none"
                    stroke={secondaryColor}
                    strokeWidth={3}
                  />
                  {linePoints.map((point, index) => (
                    <Circle
                      key={index}
                      cx={point.x}
                      cy={point.y}
                      r={4}
                      fill={secondaryColor}
                    />
                  ))}
                </>
              );
            })()}
          </>
        )}

        {/* Labels */}
        {showLabels &&
          primaryData.map((item, index) => {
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

