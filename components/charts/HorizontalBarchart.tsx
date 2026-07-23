import { refundAmount } from '@/utils/currency';
import React, { useState } from 'react';
import { ScrollView, View } from 'react-native';
import Svg, { G, Line, Rect, Text as SvgText } from 'react-native-svg';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface ChartDataPoint {
  label: string;
  value: number;
  /** Accepts both `color` and `frontColor` so either prop works */
  frontColor?: string;
  color?: string;
}

/** Internal coordinate size (not exposed as props — chart scales via viewBox + aspectRatio). */
const VIEW_WIDTH = 320;
const VIEW_HEIGHT = 240;

export interface BarChartProps {
  data: ChartDataPoint[];
  /** Outer padding on all sides */
  padding?: number;
  showLabels?: boolean;
  showGrid?: boolean;
  backgroundColor?: string;
  /** Height of each bar in px */
  barHeight?: number;
  /** Gap between bars in px */
  barSpacing?: number;
  borderRadius?: number;
  /** Fallback bar color */
  barColor?: string;
  /** Number of X-axis ticks (default 5) */
  tickCount?: number;
  /** Custom tick formatter — defaults to refundAmount() */
  formatTick?: (value: number) => string;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function niceMax(raw: number): number {
  if (raw <= 0) return 10;
  const mag = Math.pow(10, Math.floor(Math.log10(raw)));
  return Math.ceil(raw / mag) * mag;
}

function defaultFormatTick(value: number): string {
  return `₹${refundAmount(value, 0)}`;
}

// ─── Component ────────────────────────────────────────────────────────────────

export const HorizontalBarChartSiteExpense: React.FC<BarChartProps> = ({
  data,
  padding = 16,
  showLabels = true,
  showGrid = true,
  backgroundColor = 'transparent',
  barHeight = 30,
  barSpacing = 10,
  borderRadius = 6,
  barColor = '#3B82F6',
  tickCount = 5,
  formatTick = defaultFormatTick,
}) => {
  const [containerWidth, setContainerWidth] = useState<number>(VIEW_WIDTH);
  const width = Math.max(120, containerWidth);

  // ── Layout constants ────────────────────────────────────────────────────────
  //
  //  |← padding →|← Y_LABEL_WIDTH →|←────── chartWidth ──────→|← padding →|
  //  |            |                  |                           |            |
  //  |            Mon ███████████████ ₹42K                       |            |
  //  |            Tue ██████████████████████ ₹78K                |            |
  //  |            ...                                            |            |
  //  |            |←── chartLeft ──────────────────── chartRight→|            |
  //  |                                                                         |
  //  |←─────────────────────── width ─────────────────────────────────────────|

  const Y_LABEL_WIDTH = showLabels ? 36 : 0; // room for "Mon", "Tue" etc.
  const X_AXIS_HEIGHT = 26;                   // room for tick labels below baseline

  const chartLeft   = padding + Y_LABEL_WIDTH;
  const chartRight  = width - padding;
  const chartTop    = padding;
  const baseChartHeight = VIEW_HEIGHT - (padding * 2) - X_AXIS_HEIGHT;
  const totalBarSpace = data.length > 0 ? (data.length * barHeight) + ((data.length - 1) * barSpacing) : 0;
  const chartHeight = Math.max(baseChartHeight, totalBarSpace);
  const height = chartTop + chartHeight + padding + X_AXIS_HEIGHT;
  const chartBottom = height - padding - X_AXIS_HEIGHT;
  const chartWidth  = chartRight - chartLeft;

  // ── Data ────────────────────────────────────────────────────────────────────

  const rawMax   = Math.max(...data.map(d => d.value), 1);
  const maxValue = niceMax(rawMax);

  // Keep bar size fixed; center rows when there are fewer bars.
  const effectiveBarHeight = barHeight;
  const barRowStartY =
    chartTop + Math.max(0, (chartHeight - totalBarSpace) / 2);

  // X position for a given data value
  const valueToX = (v: number) => chartLeft + (v / maxValue) * chartWidth;

  // Y position (top edge) of bar at index i
  const barTopY = (i: number) => barRowStartY + i * (effectiveBarHeight + barSpacing);

  // Tick values on the X axis
  const ticks = Array.from(
    { length: tickCount + 1 },
    (_, i) => (maxValue / tickCount) * i,
  );

  // ── Render ──────────────────────────────────────────────────────────────────

  return (
    <View
      style={{ width: '100%', backgroundColor }}
      onLayout={(e) => {
        const nextWidth = e.nativeEvent.layout.width;
        if (nextWidth > 0 && nextWidth !== containerWidth) {
          setContainerWidth(nextWidth);
        }
      }}
    >
      <ScrollView
        style={{ width: '100%', height: VIEW_HEIGHT }}
        contentContainerStyle={{ minHeight: VIEW_HEIGHT }}
        showsVerticalScrollIndicator={data.length > 6}
        nestedScrollEnabled
        keyboardShouldPersistTaps="handled"
        scrollEnabled={true}
        persistentScrollbar={true}
      >
        <Svg width={width} height={height}>

        {/* ── Background tracks ── */}
        {data.map((_, i) => (
          <Rect
            key={`track-${i}`}
            x={chartLeft}
            y={barTopY(i)}
            width={chartWidth}
            height={effectiveBarHeight}
            fill="#F3F4F6"
            rx={borderRadius}
            ry={borderRadius}
          />
        ))}

        {/* ── Grid lines + tick labels ── */}
        {showGrid &&
          ticks.map((tick, i) => {
            const x = valueToX(tick);
            return (
              <G key={`tick-${i}`}>
                {/* Vertical dashed grid line (solid for the first / zero line) */}
                <Line
                  x1={x} y1={chartTop}
                  x2={x} y2={chartBottom}
                  stroke="#E5E7EB"
                  strokeWidth="1"
                  strokeDasharray={i === 0 ? undefined : '4,3'}
                />
                {/* Tick label below baseline */}
                <SvgText
                  x={x}
                  y={chartBottom + 14}
                  fontSize="9"
                  fill="#9CA3AF"
                  textAnchor="middle"
                >
                  {formatTick(tick)}
                </SvgText>
              </G>
            );
          })}

        {/* ── X-axis baseline ── */}
        <Line
          x1={chartLeft}  y1={chartBottom}
          x2={chartRight} y2={chartBottom}
          stroke="#E5E7EB"
          strokeWidth="1"
        />

        {/* ── Bars + labels ── */}
        {data.map((item, i) => {
          // FIX: accept both `color` and `frontColor` from data items
          const fillColor = item.frontColor ?? item.color ?? barColor;

          const barLen = Math.max(0, (item.value / maxValue) * chartWidth);
          const y      = barTopY(i);
          // Vertical centre of the bar for text alignment
          const midY   = y + effectiveBarHeight / 2 + 4;

          // FIX: value label positioned just after bar tip, not hardcoded at +100
          const labelX        = chartLeft + barLen + 5;
          const labelOverflow = labelX + 42 > chartRight;

          return (
            <G key={`bar-${i}`}>

              {/* Y-axis label */}
              {showLabels && (
                <SvgText
                  x={chartLeft - 5}
                  y={midY}
                  fontSize="10"
                  fill="#374151"
                  textAnchor="end"
                >
                  {item.label}
                </SvgText>
              )}

              {/* Bar */}
              <Rect
                x={chartLeft}
                y={y}
                width={barLen}
                height={effectiveBarHeight}
                fill={fillColor}
                rx={borderRadius}
                ry={borderRadius}
              />

              {/* Value label — flips white inside bar if it would overflow */}
              {showLabels && (
                <SvgText
                  x={labelOverflow ? chartLeft + barLen - 5 : labelX}
                  y={midY}
                  fontSize="9"
                  fontWeight="600"
                  fill={labelOverflow ? '#FFFFFF' : '#6B7280'}
                  textAnchor={labelOverflow ? 'end' : 'start'}
                >
                  {`₹${refundAmount(item.value, 2)}`}
                </SvgText>
              )}
            </G>
          );
        })}
        </Svg>
      </ScrollView>
    </View>
  );
};

export default HorizontalBarChartSiteExpense;