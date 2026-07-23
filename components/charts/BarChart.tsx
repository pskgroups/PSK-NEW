import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { G, Line, Rect, Text as SvgText } from 'react-native-svg';
import { BarChartProps, ChartDataPoint } from './types';
import {
  calculateMaxValue,
  defaultColors,
} from './utils';

export const VerticalBarChart: React.FC<BarChartProps> = ({
  data,
  width = 300,
  height = 200,
  padding = 20,
  showLabels = true,
  showGrid = true,
  showLegend = false,
  colors = defaultColors,
  backgroundColor = 'transparent',
  barWidth,
  barSpacing = 10,
  borderRadius = 4,

  stacked = false,
  grouped = false,
}) => {
  const yAxisWidth = 40; // space for Y axis labels

const chartWidth = width - padding * 2 - yAxisWidth;
const chartHeight = height - padding * 2 - (showLabels ? 30 : 0);
  const rawMaxValue = calculateMaxValue(data as ChartDataPoint[]);
  const maxValue = rawMaxValue + 9999;
  const barCount = data.length;
  const availableWidth = chartWidth - (barCount - 1) * barSpacing;
  const calculatedBarWidth = barWidth || availableWidth / barCount;

  const gridLines = 5;
  const gridStep = maxValue / gridLines;

  return (
    <View style={[styles.container, { width, height, backgroundColor }]}>
      <Svg width={width} height={height}>
        {/* Y-axis line */}
        <Line
          x1={padding + yAxisWidth}
          y1={padding}
          x2={padding + yAxisWidth}
          y2={padding + chartHeight}
          stroke="#E5E7EB"
          strokeWidth="1"
        />

        {/* Grid lines */}
        {showGrid &&
          Array.from({ length: gridLines + 1 }).map((_, i) => {
            const y = padding + (chartHeight / gridLines) * i;
            const value = Math.max(0, maxValue - gridStep * i);

            return (
              <G key={i}>
                <Line
                  x1={padding + yAxisWidth}
                  y1={y}
                  x2={width - padding}
                  y2={y}
                  stroke="#E5E7EB"
                  strokeWidth="1"
                  strokeDasharray="4,4"
                />
                <SvgText
                  x={padding + yAxisWidth - 5}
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

        {/* Bars */}
        {(data as ChartDataPoint[]).map((item, index) => {
          const barHeight = normalizeValue(item.value, 0, maxValue, chartHeight);
          const x = padding + yAxisWidth + index * (calculatedBarWidth + barSpacing);
          const y = padding + chartHeight - barHeight;
          const color = item.color || getColor(index, colors);

          return (
            <G key={index}>
              <Rect
                x={x}
                y={y}
                width={calculatedBarWidth}
                height={barHeight}
                fill={color}
                rx={borderRadius}
                ry={borderRadius}
              />
              {showLabels && (
                <>
                  <SvgText
                    x={x + calculatedBarWidth / 2}
                    y={y - 5}
                    fontSize="10"
                    fill="#374151"
                    textAnchor="middle"
                  >
                    {formatNumber(item.value)}
                  </SvgText>
                  {item.label && (
                    <SvgText
                      x={x + calculatedBarWidth / 2}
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

export const HorizontalBarChart: React.FC<BarChartProps> = ({
  data,
  width = 300,
  height = 200,
  padding = 20,
  showLabels = true,
  showGrid = true,
  showLegend = false,
  colors = defaultColors,
  backgroundColor = 'transparent',
  barWidth = 20,
  barSpacing = 10,
  borderRadius = 4,
}) => {
  const chartWidth = width - padding * 2 - (showLabels ? 80 : 0);
  const chartHeight = height - padding * 2;
  const maxValue = calculateMaxValue(data as ChartDataPoint[]);
  const barCount = data.length;
  const availableHeight = chartHeight - (barCount - 1) * barSpacing;
  const calculatedBarWidth = barWidth || availableHeight / barCount;

  return (
    <View style={[styles.container, { width, height, backgroundColor }]}>
      <Svg width={width} height={height}>
        {/* Grid lines */}
        {showGrid &&
          Array.from({ length: 5 }).map((_, i) => {
            const x = padding + (chartWidth / 5) * i;
            return (
              <Line
                key={i}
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

        {/* Bars */}
        {(data as ChartDataPoint[]).map((item, index) => {
          const barLength = normalizeValue(item.value, 0, maxValue, chartWidth);
          const y = padding + index * (calculatedBarWidth + barSpacing);
          const color = item.color || getColor(index, colors);

          return (
            <G key={index}>
              <Rect
                x={padding + (showLabels ? 80 : 0)}
                y={y}
                width={barLength}
                height={calculatedBarWidth}
                fill={color}
                rx={borderRadius}
                ry={borderRadius}
              />
              {showLabels && (
                <>
                  {item.label && (
                    <SvgText
                      x={padding}
                      y={y + calculatedBarWidth / 2 + 4}
                      fontSize="10"
                      fill="#374151"
                      textAnchor="start"
                    >
                      {item.label}
                    </SvgText>
                  )}
                  <SvgText
                    x={padding + (showLabels ? 80 : 0) + barLength + 5}
                    y={y + calculatedBarWidth / 2 + 4}
                    fontSize="10"
                    fill="#6B7280"
                    textAnchor="start"
                  >
                    {formatNumber(item.value)}
                  </SvgText>
                </>
              )}
            </G>
          );
        })}
      </Svg>
    </View>
  );
};

export const StackedBarChart: React.FC<BarChartProps & { labelStartX?: number }> = ({
  data,
  width = 300,
  height = 200,
  padding = 20,
  showLabels = true,
  showGrid = true,
  colors = defaultColors,
  backgroundColor = 'transparent',
  barWidth,
  barSpacing = 10,
  borderRadius = 4,
  orientation = 'vertical',
  labelStartX,
}) => {
  // For stacked, data should be MultiSeriesDataPoint[]
  const multiData = data as any[];
  const chartHeight = height - padding * 2 - (showLabels ? 30 : 0);
  const barCount = multiData.length;
  
  // Calculate available width for horizontal bars (accounting for label space)
  // If labelStartX is provided, use it to align with section title; otherwise use default
  const labelX = labelStartX !== undefined ? labelStartX : (padding + 5);
  const estimatedLabelWidth = 60; // Estimated max width for labels
  const gapBetweenLabelAndBar = 8; // Gap between label end and bar start
  const barStartX = showLabels ? (labelX + estimatedLabelWidth + gapBetweenLabelAndBar) : padding;
  const availableBarWidth = width - barStartX - padding; // Available width for bars
  const chartWidth = availableBarWidth; // This is the actual width available for bars
  
  const availableWidth = chartWidth - (barCount - 1) * barSpacing;
  const calculatedBarWidth = barWidth || availableWidth / barCount;

  // Calculate max total value across all series
  const maxTotal = Math.max(
    ...multiData.map((item) =>
      Array.isArray(item.values) ? item.values.reduce((a: number, b: number) => a + b, 0) : item.value
    )
  );

  if (orientation === 'horizontal') {
    return (
      <View style={[styles.container, { width, height, backgroundColor }]}>
        <Svg width={width} height={height}>
          {multiData.map((item, index) => {
            const values = Array.isArray(item.values) ? item.values : [item.value];
            const total = values.reduce((a: number, b: number) => a + b, 0);
            const barLength = normalizeValue(total, 0, maxTotal, chartWidth);
            const y = padding + index * (calculatedBarWidth + barSpacing);
            let currentX = barStartX;

            return (
              <G key={index}>
                {values.map((value: number, seriesIndex: number) => {
                  const segmentLength = normalizeValue(value, 0, maxTotal, chartWidth);
                  const color = (item.colors && item.colors[seriesIndex]) || getColor(seriesIndex, colors);
                  const segmentX = currentX;
                  const segment = (
                    <Rect
                      key={seriesIndex}
                      x={currentX}
                      y={y}
                      width={segmentLength}
                      height={calculatedBarWidth}
                      fill={color}
                      rx={0}
                      ry={0}
                    />
                  );
                  currentX += segmentLength;
                  return (
                    <G key={seriesIndex}>
                      {segment}
                      {showLabels && value > 0 && segmentLength > 20 && (
                        <SvgText
                          x={segmentX + segmentLength / 2}
                          y={y + calculatedBarWidth / 2 + 4}
                          fontSize="10"
                          fill="#fff"
                          textAnchor="middle"
                          fontWeight="bold"
                        >
                          {formatNumber(value)}
                        </SvgText>
                      )}
                    </G>
                  );
                })}
                {showLabels && item.label && (
                  <SvgText
                    x={labelStartX !== undefined ? labelStartX : padding + 5}
                    y={y + calculatedBarWidth / 2 + 4}
                    fontSize="10"
                    fill="#374151"
                    textAnchor="start"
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
  }

  // Vertical stacked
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
          const x = padding + index * (calculatedBarWidth + barSpacing);
          let currentY = padding + chartHeight - totalHeight;

          return (
            <G key={index}>
              {values.map((value: number, seriesIndex: number) => {
                const segmentHeight = normalizeValue(value, 0, maxTotal, chartHeight);
                const color = (item.colors && item.colors[seriesIndex]) || getColor(seriesIndex, colors);
                const segmentY = currentY;
                const segment = (
                  <Rect
                    key={seriesIndex}
                    x={x}
                    y={currentY}
                    width={calculatedBarWidth}
                    height={segmentHeight}
                    fill={color}
                    rx={0}
                    ry={0}
                  />
                );
                currentY += segmentHeight;
                return (
                  <G key={seriesIndex}>
                    {segment}
                    {showLabels && value > 0 && segmentHeight > 15 && (
                      <SvgText
                        x={x + calculatedBarWidth / 2}
                        y={segmentY + segmentHeight / 2 + 4}
                        fontSize="10"
                        fill="#fff"
                        textAnchor="middle"
                        fontWeight="bold"
                      >
                        {formatNumber(value)}
                      </SvgText>
                    )}
                  </G>
                );
              })}
              {showLabels && item.label && (
                <SvgText
                  x={x + calculatedBarWidth / 2}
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

export const GroupedBarChart: React.FC<BarChartProps> = ({
  data,
  width = 300,
  height = 200,
  padding = 20,
  showLabels = true,
  showGrid = true,
  colors = defaultColors,
  backgroundColor = 'transparent',
  barSpacing = 10,
  borderRadius = 4,
  orientation = 'vertical',
}) => {
  // For grouped, data should be MultiSeriesDataPoint[]
  const multiData = data as any[];
  const chartWidth = width - padding * 2;
  const chartHeight = height - padding * 2 - (showLabels ? 30 : 0);
  const barCount = multiData.length;
  const groupSpacing = 20;
  const availableWidth = chartWidth - (barCount - 1) * groupSpacing;
  const groupWidth = availableWidth / barCount;

  // Determine number of series
  const seriesCount = Math.max(
    ...multiData.map((item) => (Array.isArray(item.values) ? item.values.length : 1))
  );
  const barWidth = (groupWidth - (seriesCount - 1) * barSpacing) / seriesCount;
  const maxValue = Math.max(
    ...multiData.flatMap((item) =>
      Array.isArray(item.values) ? item.values : [item.value]
    )
  );

  if (orientation === 'horizontal') {
    return (
      <View style={[styles.container, { width, height, backgroundColor }]}>
        <Svg width={width} height={height}>
          {multiData.map((item, groupIndex) => {
            const values = Array.isArray(item.values) ? item.values : [item.value];
            const y = padding + groupIndex * (30 + groupSpacing);

            return (
              <G key={groupIndex}>
                {values.map((value: number, seriesIndex: number) => {
                  const barLength = normalizeValue(value, 0, maxValue, chartWidth);
                  const barY = y + seriesIndex * (barWidth + barSpacing);
                  const color = (item.colors && item.colors[seriesIndex]) || getColor(seriesIndex, colors);

                  return (
                    <Rect
                      key={seriesIndex}
                      x={padding + (showLabels ? 80 : 0)}
                      y={barY}
                      width={barLength}
                      height={barWidth}
                      fill={color}
                      rx={borderRadius}
                      ry={borderRadius}
                    />
                  );
                })}
                {showLabels && item.label && (
                  <SvgText
                    x={padding}
                    y={y + (seriesCount * (barWidth + barSpacing)) / 2 + 4}
                    fontSize="10"
                    fill="#374151"
                    textAnchor="start"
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
  }

  // Vertical grouped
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
                const barHeight = normalizeValue(value, 0, maxValue, chartHeight);
                const barX = groupX + seriesIndex * (barWidth + barSpacing);
                const barY = padding + chartHeight - barHeight;
                const color = (item.colors && item.colors[seriesIndex]) || getColor(seriesIndex, colors);

                return (
                  <Rect
                    key={seriesIndex}
                    x={barX}
                    y={barY}
                    width={barWidth}
                    height={barHeight}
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

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    // paddingLeft: 0,
  },
});



const normalizeValue = (
  value: number,
  min: number,
  max: number,
  chartWidth: number
) => {
  if (max === 0) return 0;
  return ((value - min) / (max - min)) * chartWidth;
};

const formatNumber = (num: number) => {
  if (num >= 1000) return `₹${(num / 1000).toFixed(1)}K`;
  return `₹${num}`;
};

const getColor = (index: number, colors: string[]) => {
  return colors[index % colors.length];
};

export const HorizontalBarChartsiteExpense: React.FC<BarChartProps> = ({
  data,
  width = 320,
  height = 220,
  padding = 20,
  showLabels = true,
  showGrid = true,
  colors = defaultColors,
  backgroundColor = 'transparent',
  barWidth = 20,
  barSpacing = 10,
  borderRadius = 6,
}) => {
  const labelOffset = showLabels ? 25 : 0;

  // console.log('labelOffset', labelOffset);

  const chartWidth = width - padding * 2 - labelOffset;
  const chartHeight = height - padding * 2;

  const maxValue = calculateMaxValue(data as ChartDataPoint[]);
  const barCount = data.length;

  const availableHeight = chartHeight - (barCount - 1) * barSpacing;
  const calculatedBarWidth = barWidth || availableHeight / barCount;

  return (
    <View style={{ width, height, backgroundColor }}>
      <Svg width={width} height={height}>

        {/* ✅ GRID LINES (X Axis) */}
        {showGrid &&
          Array.from({ length: 6 }).map((_, i) => {
            const x = padding + labelOffset + (chartWidth / 5) * i;

            return (
              <Line
                key={i}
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

        {/* ✅ X-AXIS LABELS (₹ VALUES) */}
        <>
          {Array.from({ length: 6 }).map((_, i) => {
            const value = (maxValue / 5) * i;
            const x = padding + labelOffset + (chartWidth / 5) * i;

            console.log('x', x);
            console.log(('chartWidth'), chartWidth);

            return (
              <SvgText
                key={`x-${i}`}
                x={x}
                y={height - padding + 7}
                fontSize="10"
                fill="#6B7280"
                textAnchor="middle"
                dy="1.2em"
              >
                ₹{Math.round(value / 1000)}K
              </SvgText>
            );
          })}

          {/* ✅ Single X-axis line */}
          <Line
            x1={padding + labelOffset }
            y1={height - padding + 8}   // 👈 move down
            x2={padding + labelOffset + chartWidth}
            y2={height - padding + 8}   // 👈 same here
            stroke="#E5E7EB"
            strokeWidth={1}
          />
        </>

        {/* ✅ BARS */}
        {data.map((item, index) => {
          console.log('item', data);
          const barLength = normalizeValue(
            Number((item as any).value),
            0,
            maxValue,
            chartWidth,
          );

          const y = padding + index * (calculatedBarWidth + barSpacing);
          const color = (item as any).frontColor || '#3B82F6';

          return (
            <G key={index}>
              {/* BAR */}
              <Rect
                x={padding + labelOffset}
                y={y}
                width={barLength}
                height={calculatedBarWidth}
                fill={color}
                rx={borderRadius}
                ry={borderRadius}
              />

              {/* Y-AXIS LABEL (DAY) */}
              {showLabels && (
                <SvgText
                  x={padding}
                  y={y + calculatedBarWidth / 2 + 4}
                  fontSize="11"
                  fill="#374151"
                >
                  {item.label}
                </SvgText>
              )}

              {/* VALUE LABEL */}
              {showLabels && (
                <SvgText
                  x={padding + labelOffset + 100}
                  y={y + calculatedBarWidth / 2 + 4}
                  fontSize="10"
                  fill="#6B7280"
                >
                  {formatNumber((item as any).value)}
                </SvgText>
              )}
            </G>
          );
        })}
      </Svg>
    </View>
  );
};

