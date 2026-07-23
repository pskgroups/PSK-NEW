import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { G, Line, Path, Text as SvgText } from 'react-native-svg';
import { PieChartProps } from './types';
import { defaultColors, getColor, polarToCartesian } from './utils';
import { refundAmount } from '@/utils/currency';

export const StandardPieChart: React.FC<PieChartProps> = ({
  data,
  size = 200,
  showLabels = true,
  showLegend = true,
  colors = defaultColors,
  labelFontSize,
}) => {
  const centerX = size / 2;
  const centerY = size / 2;
  const radius = size / 2 - 20;
  const total = data.reduce((sum, item) => sum + item.value, 0);

  let currentAngle = 0;

  const paths = data.map((item, index) => {
    const angle = (item.value / total) * 360;
    const startAngle = currentAngle;
    const endAngle = currentAngle + angle;
    currentAngle += angle;

    const start = polarToCartesian(centerX, centerY, radius, startAngle);
    const end = polarToCartesian(centerX, centerY, radius, endAngle);

    const largeArcFlag = angle > 180 ? 1 : 0;
    const color = item.color || getColor(index, colors);

    const pathData = [
      `M ${centerX} ${centerY}`,
      `L ${start.x} ${start.y}`,
      `A ${radius} ${radius} 0 ${largeArcFlag} 1 ${end.x} ${end.y}`,
      'Z',
    ].join(' ');

    // Label position
    const labelAngle = startAngle + angle / 2;
    const labelRadius = radius * 0.7;
    const labelPos = polarToCartesian(centerX, centerY, labelRadius, labelAngle);

    return {
      path: pathData,
      color,
      labelPos,
      label: item.label || '',
      value: item.value,
      percentage: ((item.value / total) * 100).toFixed(1),
    };
  });

  return (
    <View style={styles.container}>
      <Svg width={size} height={size}>
        {paths.map((item, index) => (
          <G key={index}>
            <Path d={item.path} fill={item.color} stroke="#fff" strokeWidth={2} />
            {showLabels && item.value > total * 0.05 && (
              <SvgText
                x={item.labelPos.x}
                y={item.labelPos.y}
                fontSize={labelFontSize ? String(labelFontSize) : "12"}
                fill="#fff"
                textAnchor="middle"
                fontWeight="bold"
              >
                {item.value}
              </SvgText>
            )}
          </G>
        ))}
      </Svg>
      {showLegend && (
        <View style={styles.legend}>
          {data.map((item, index) => {
            const color = item.color || getColor(index, colors);
            return (
              <View key={index} style={styles.legendItem}>
                <View style={[styles.legendColor, { backgroundColor: color }]} />
                <Text style={styles.legendText}>
                  {item.label || `Item ${index + 1}`}: {item.value}
                </Text>
              </View>
            );
          })}
        </View>
      )}
    </View>
  );
};

export const DonutChart: React.FC<PieChartProps> = ({
  data,
  size = 200,
  innerRadius = 60,
  showLabels = true,
  showLegend = true,
  colors = defaultColors,
  labelFontSize,
  onSlicePress,
  labelsOutside = false,
}) => {
  const padding = labelsOutside ? 24 : 0;
  const totalSize = size + padding * 2;
  const centerX = totalSize / 2;
  const centerY = totalSize / 2;
  const outerRadius = size / 2 - 20;
  const total = data.reduce((sum, item) => sum + item.value, 0);
  const labelRadiusOffset = labelsOutside ? 22 : 0;

  let currentAngle = 0;

  const paths = data.map((item, index) => {
    const angle = (item.value / total) * 360;
    const startAngle = currentAngle;
    // Handle full circle case - use 359.99 instead of 360 to avoid rendering issues
    const adjustedAngle = angle >= 360 ? 359.99 : angle;
    const endAngle = currentAngle + adjustedAngle;
    currentAngle += angle;

    const startOuter = polarToCartesian(centerX, centerY, outerRadius, startAngle);
    const endOuter = polarToCartesian(centerX, centerY, outerRadius, endAngle);
    const startInner = polarToCartesian(centerX, centerY, innerRadius, startAngle);
    const endInner = polarToCartesian(centerX, centerY, innerRadius, endAngle);

    const largeArcFlag = adjustedAngle > 180 ? 1 : 0;
    const color = item.color || getColor(index, colors);

    // Special handling for full circle (or near-full circle)
    let pathData: string;
    if (adjustedAngle >= 359.99) {
      // Draw as two 180-degree arcs to ensure proper rendering
      const midAngle = startAngle + 180;
      const midOuter = polarToCartesian(centerX, centerY, outerRadius, midAngle);
      const midInner = polarToCartesian(centerX, centerY, innerRadius, midAngle);
      
      pathData = [
        `M ${startOuter.x} ${startOuter.y}`,
        `A ${outerRadius} ${outerRadius} 0 1 1 ${midOuter.x} ${midOuter.y}`,
        `A ${outerRadius} ${outerRadius} 0 1 1 ${endOuter.x} ${endOuter.y}`,
        `L ${endInner.x} ${endInner.y}`,
        `A ${innerRadius} ${innerRadius} 0 1 0 ${midInner.x} ${midInner.y}`,
        `A ${innerRadius} ${innerRadius} 0 1 0 ${startInner.x} ${startInner.y}`,
        'Z',
      ].join(' ');
    } else {
      pathData = [
        `M ${startOuter.x} ${startOuter.y}`,
        `A ${outerRadius} ${outerRadius} 0 ${largeArcFlag} 1 ${endOuter.x} ${endOuter.y}`,
        `L ${endInner.x} ${endInner.y}`,
        `A ${innerRadius} ${innerRadius} 0 ${largeArcFlag} 0 ${startInner.x} ${startInner.y}`,
        'Z',
      ].join(' ');
    }

    const labelAngle = startAngle + angle / 2;
    const labelRadius = labelsOutside
      ? outerRadius + labelRadiusOffset
      : (outerRadius + innerRadius) / 2;
    const labelPos = polarToCartesian(centerX, centerY, labelRadius, labelAngle);
    const lineStart = labelsOutside ? polarToCartesian(centerX, centerY, outerRadius, labelAngle) : null;
    const lineEnd = labelsOutside ? polarToCartesian(centerX, centerY, labelRadius - 10, labelAngle) : null;

    // Calculate percentage for display logic
    const percentage = (item.value / total) * 100;

    // Determine font size based on slice size
    const baseFontSize = labelFontSize ? Number(labelFontSize) : 12;
    let fontSize = baseFontSize;

    // Adjust font size based on slice size
    if (angle < 10) {
      fontSize = Math.max(8, baseFontSize * 0.7);
    } else if (angle < 20) {
      fontSize = Math.max(9, baseFontSize * 0.85);
    }

    // For very small slices (when labels inside), position label closer to outer edge
    const adjustedLabelRadius = !labelsOutside && angle < 15 ? labelRadius * 1.15 : labelRadius;
    const adjustedLabelPos = !labelsOutside && angle < 15
      ? polarToCartesian(centerX, centerY, adjustedLabelRadius, labelAngle)
      : labelPos;

    return {
      path: pathData,
      color,
      labelPos: adjustedLabelPos,
      lineStart,
      lineEnd,
      label: item.label || '',
      value: item.value,
      percentage: percentage.toFixed(1),
      angle,
      fontSize,
      showLabel: angle >= 5,
      labelsOutside,
    };
  });

  return (
    <View style={styles.container}>
      <Svg width={totalSize} height={totalSize}>
        {paths.map((item, index) => (
          <G key={index}>
            <Path 
              d={item.path} 
              fill={item.color} 
              stroke="#fff" 
              strokeWidth={2}
              onPress={onSlicePress ? () => onSlicePress(item.label, item.value, index) : undefined}
            />
            {showLabels && item.showLabel && item.labelsOutside && item.lineStart && item.lineEnd && (
              <Line
                x1={item.lineStart.x}
                y1={item.lineStart.y}
                x2={item.lineEnd.x}
                y2={item.lineEnd.y}
                stroke="#9ca3af"
                strokeWidth={1}
              />
            )}
            {showLabels && item.showLabel && (
              <SvgText
                x={item.labelPos.x}
                y={item.labelPos.y}
                fontSize={String(item.fontSize)}
                fill={item.labelsOutside ? '#374151' : '#fff'}
                textAnchor="middle"
                fontWeight="bold"
              >
                {refundAmount(item.value)}
              </SvgText>
            )}
          </G>
        ))}
      </Svg>
      {showLegend && (
        <View style={styles.legend}>
          {data.map((item, index) => {
            const color = item.color || getColor(index, colors);
            return (
              <View key={index} style={styles.legendItem}>
                <View style={[styles.legendColor, { backgroundColor: color }]} />
                <Text style={styles.legendText}>
                  {item.label || `Item ${index + 1}`}: {item.value}
                </Text>
              </View>
            );
          })}
        </View>
      )}
    </View>
  );
};

export const ExplodedPieChart: React.FC<PieChartProps> = ({
  data,
  size = 200,
  showLabels = true,
  showLegend = true,
  colors = defaultColors,
  labelFontSize,
}) => {
  const centerX = size / 2;
  const centerY = size / 2;
  const radius = size / 2 - 30;
  const explodeOffset = 15;
  const total = data.reduce((sum, item) => sum + item.value, 0);

  let currentAngle = 0;

  const paths = data.map((item, index) => {
    const angle = (item.value / total) * 360;
    const startAngle = currentAngle;
    const endAngle = currentAngle + angle;
    const midAngle = startAngle + angle / 2;
    currentAngle += angle;

    // Calculate explode offset
    const offsetX = Math.cos(((midAngle - 90) * Math.PI) / 180) * explodeOffset;
    const offsetY = Math.sin(((midAngle - 90) * Math.PI) / 180) * explodeOffset;

    const adjustedCenterX = centerX + offsetX;
    const adjustedCenterY = centerY + offsetY;

    const start = polarToCartesian(adjustedCenterX, adjustedCenterY, radius, startAngle);
    const end = polarToCartesian(adjustedCenterX, adjustedCenterY, radius, endAngle);

    const largeArcFlag = angle > 180 ? 1 : 0;
    const color = item.color || getColor(index, colors);

    const pathData = [
      `M ${adjustedCenterX} ${adjustedCenterY}`,
      `L ${start.x} ${start.y}`,
      `A ${radius} ${radius} 0 ${largeArcFlag} 1 ${end.x} ${end.y}`,
      'Z',
    ].join(' ');

    const labelAngle = startAngle + angle / 2;
    const labelRadius = radius * 0.7;
    const labelPos = polarToCartesian(adjustedCenterX, adjustedCenterY, labelRadius, labelAngle);

    return {
      path: pathData,
      color,
      labelPos,
      label: item.label || '',
      value: item.value,
      percentage: ((item.value / total) * 100).toFixed(1),
    };
  });

  return (
    <View style={styles.container}>
      <Svg width={size} height={size}>
        {paths.map((item, index) => (
          <G key={index}>
            <Path d={item.path} fill={item.color} stroke="#fff" strokeWidth={2} />
            {showLabels && item.value > total * 0.05 && (
              <SvgText
                x={item.labelPos.x}
                y={item.labelPos.y}
                fontSize={labelFontSize ? String(labelFontSize) : "12"}
                fill="#fff"
                textAnchor="middle"
                fontWeight="bold"
              >
                {item.value}
              </SvgText>
            )}
          </G>
        ))}
      </Svg>
      {showLegend && (
        <View style={styles.legend}>
          {data.map((item, index) => {
            const color = item.color || getColor(index, colors);
            return (
              <View key={index} style={styles.legendItem}>
                <View style={[styles.legendColor, { backgroundColor: color }]} />
                <Text style={styles.legendText}>
                  {item.label || `Item ${index + 1}`}: {item.value}
                </Text>
              </View>
            );
          })}
        </View>
      )}
    </View>
  );
};

export const SemiCirclePieChart: React.FC<PieChartProps> = ({
  data,
  size = 200,
  showLabels = true,
  showLegend = true,
  colors = defaultColors,
  labelFontSize,
}) => {
  const centerX = size / 2;
  const centerY = size - 20;
  const radius = size / 2 - 20;
  const total = data.reduce((sum, item) => sum + item.value, 0);

  let currentAngle = 180; // Start from left

  const paths = data.map((item, index) => {
    const angle = (item.value / total) * 180; // Half circle
    const startAngle = currentAngle;
    const endAngle = currentAngle + angle;
    currentAngle += angle;

    const start = polarToCartesian(centerX, centerY, radius, startAngle);
    const end = polarToCartesian(centerX, centerY, radius, endAngle);

    const largeArcFlag = angle > 90 ? 1 : 0;
    const color = item.color || getColor(index, colors);

    const pathData = [
      `M ${centerX} ${centerY}`,
      `L ${start.x} ${start.y}`,
      `A ${radius} ${radius} 0 ${largeArcFlag} 1 ${end.x} ${end.y}`,
      'Z',
    ].join(' ');

    const labelAngle = startAngle + angle / 2;
    const labelRadius = radius * 0.7;
    const labelPos = polarToCartesian(centerX, centerY, labelRadius, labelAngle);

    return {
      path: pathData,
      color,
      labelPos,
      label: item.label || '',
      value: item.value,
      percentage: ((item.value / total) * 100).toFixed(1),
    };
  });

  return (
    <View style={styles.container}>
      <Svg width={size} height={size}>
        {paths.map((item, index) => (
          <G key={index}>
            <Path d={item.path} fill={item.color} stroke="#fff" strokeWidth={2} />
            {showLabels && item.value > total * 0.05 && (
              <SvgText
                x={item.labelPos.x}
                y={item.labelPos.y}
                fontSize={labelFontSize ? String(labelFontSize) : "12"}
                fill="#fff"
                textAnchor="middle"
                fontWeight="bold"
              >
                {item.value}
              </SvgText>
            )}
          </G>
        ))}
      </Svg>
      {showLegend && (
        <View style={styles.legend}>
          {data.map((item, index) => {
            const color = item.color || getColor(index, colors);
            return (
              <View key={index} style={styles.legendItem}>
                <View style={[styles.legendColor, { backgroundColor: color }]} />
                <Text style={styles.legendText}>
                  {item.label || `Item ${index + 1}`}: {item.value}
                </Text>
              </View>
            );
          })}
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  legend: {
    marginTop: 20,
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    margin: 5,
  },
  legendColor: {
    width: 16,
    height: 16,
    borderRadius: 2,
    marginRight: 8,
  },
  legendText: {
    fontSize: 12,
    color: '#374151',
  },
});

