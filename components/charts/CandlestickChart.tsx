import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Line, Rect, Text as SvgText, G } from 'react-native-svg';
import { CandlestickProps } from './types';
import { calculateMaxValue, calculateMinValue, normalizeValue, formatNumber } from './utils';

export const CandlestickChart: React.FC<CandlestickProps> = ({
  data,
  width = 400,
  height = 200,
  padding = 20,
  upColor = '#10B981',
  downColor = '#EF4444',
  showOHLC = false,
}) => {
  const chartWidth = width - padding * 2;
  const chartHeight = height - padding * 2 - 30;

  const highValues = data.map((d) => d.high);
  const lowValues = data.map((d) => d.low);
  const maxValue = Math.max(...highValues);
  const minValue = Math.min(...lowValues);
  const valueRange = maxValue - minValue || 1;

  const candleWidth = chartWidth / (data.length * 2);
  const candleSpacing = candleWidth;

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

        {/* Candlesticks */}
        {data.map((item, index) => {
          const x = padding + index * (candleWidth + candleSpacing) + candleSpacing;
          const centerX = x + candleWidth / 2;

          const highY = padding + chartHeight - normalizeValue(item.high, minValue, maxValue, chartHeight);
          const lowY = padding + chartHeight - normalizeValue(item.low, minValue, maxValue, chartHeight);
          const openY = padding + chartHeight - normalizeValue(item.open, minValue, maxValue, chartHeight);
          const closeY = padding + chartHeight - normalizeValue(item.close, minValue, maxValue, chartHeight);

          const isUp = item.close >= item.open;
          const color = isUp ? upColor : downColor;
          const bodyTop = Math.min(openY, closeY);
          const bodyBottom = Math.max(openY, closeY);
          const bodyHeight = Math.abs(closeY - openY) || 1;

          return (
            <G key={index}>
              {/* High-Low line */}
              <Line
                x1={centerX}
                y1={highY}
                x2={centerX}
                y2={lowY}
                stroke={color}
                strokeWidth="1"
              />

              {/* Body (Open-Close rectangle) */}
              <Rect
                x={x}
                y={bodyTop}
                width={candleWidth}
                height={bodyHeight}
                fill={color}
                stroke={color}
                strokeWidth="1"
              />

              {/* Date label */}
              <SvgText
                x={centerX}
                y={height - 5}
                fontSize="9"
                fill="#6B7280"
                textAnchor="middle"
              >
                {item.date}
              </SvgText>

              {/* OHLC labels */}
              {showOHLC && (
                <G>
                  <SvgText
                    x={centerX}
                    y={highY - 5}
                    fontSize="8"
                    fill="#6B7280"
                    textAnchor="middle"
                  >
                    H:{item.high}
                  </SvgText>
                  <SvgText
                    x={centerX}
                    y={lowY + 12}
                    fontSize="8"
                    fill="#6B7280"
                    textAnchor="middle"
                  >
                    L:{item.low}
                  </SvgText>
                </G>
              )}
            </G>
          );
        })}
      </Svg>
    </View>
  );
};

export const OHLCChart: React.FC<CandlestickProps> = ({
  data,
  width = 400,
  height = 200,
  padding = 20,
  upColor = '#10B981',
  downColor = '#EF4444',
  showOHLC = true,
}) => {
  return (
    <CandlestickChart
      data={data}
      width={width}
      height={height}
      padding={padding}
      upColor={upColor}
      downColor={downColor}
      showOHLC={showOHLC}
    />
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});

