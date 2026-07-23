import React from 'react';
import { StyleSheet, View, Text } from 'react-native';
import Svg, { Path, Circle, Text as SvgText, G } from 'react-native-svg';
import { GaugeProps } from './types';
import { polarToCartesian } from './utils';

export const GaugeChart: React.FC<GaugeProps> = ({
  value,
  min = 0,
  max = 100,
  size = 200,
  colors = ['#EF4444', '#F59E0B', '#10B981'],
  showValue = true,
  label,
}) => {
  const centerX = size / 2;
  const centerY = size / 2;
  const radius = size / 2 - 20;
  const startAngle = 180; // Start from left
  const endAngle = 0; // End at right
  const totalAngle = 180; // Semi-circle

  const normalizedValue = Math.max(min, Math.min(max, value));
  const percentage = ((normalizedValue - min) / (max - min)) * 100;
  const valueAngle = startAngle + (totalAngle * percentage) / 100;

  // Determine color based on percentage
  let color = colors[0];
  if (percentage > 66) {
    color = colors[2] || colors[0];
  } else if (percentage > 33) {
    color = colors[1] || colors[0];
  }

  // Create background arc
  const backgroundStart = polarToCartesian(centerX, centerY, radius, startAngle);
  const backgroundEnd = polarToCartesian(centerX, centerY, radius, endAngle);

  // Create value arc
  const valueStart = polarToCartesian(centerX, centerY, radius, startAngle);
  const valueEnd = polarToCartesian(centerX, centerY, radius, valueAngle);

  const largeArcFlag = totalAngle > 180 ? 1 : 0;
  const valueLargeArcFlag = (valueAngle - startAngle) > 180 ? 1 : 0;

  const backgroundPath = [
    `M ${backgroundStart.x} ${backgroundStart.y}`,
    `A ${radius} ${radius} 0 ${largeArcFlag} 1 ${backgroundEnd.x} ${backgroundEnd.y}`,
  ].join(' ');

  const valuePath = [
    `M ${valueStart.x} ${valueStart.y}`,
    `A ${radius} ${radius} 0 ${valueLargeArcFlag} 1 ${valueEnd.x} ${valueEnd.y}`,
  ].join(' ');

  return (
    <View style={[styles.container, { width: size, height: size / 2 + 40 }]}>
      <Svg width={size} height={size / 2 + 40}>
        {/* Background arc */}
        <Path
          d={backgroundPath}
          fill="none"
          stroke="#E5E7EB"
          strokeWidth="20"
          strokeLinecap="round"
        />

        {/* Value arc */}
        <Path
          d={valuePath}
          fill="none"
          stroke={color}
          strokeWidth="20"
          strokeLinecap="round"
        />

        {/* Center value */}
        {showValue && (
          <G>
            <SvgText
              x={centerX}
              y={centerY + 10}
              fontSize="32"
              fill="#374151"
              textAnchor="middle"
              fontWeight="bold"
            >
              {normalizedValue.toFixed(0)}
            </SvgText>
            {label && (
              <SvgText
                x={centerX}
                y={centerY + 35}
                fontSize="14"
                fill="#6B7280"
                textAnchor="middle"
              >
                {label}
              </SvgText>
            )}
          </G>
        )}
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

