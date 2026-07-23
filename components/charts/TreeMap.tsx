import React from 'react';
import { StyleSheet, View, Text } from 'react-native';
import Svg, { Rect, Text as SvgText, G } from 'react-native-svg';
import { TreeMapProps, ChartDataPoint } from './types';
import { getColor, defaultColors } from './utils';

interface TreeNode {
  x: number;
  y: number;
  width: number;
  height: number;
  data: ChartDataPoint;
  color: string;
}

const squarify = (
  data: ChartDataPoint[],
  x: number,
  y: number,
  width: number,
  height: number,
  colors: string[]
): TreeNode[] => {
  const total = data.reduce((sum, item) => sum + item.value, 0);
  const nodes: TreeNode[] = [];

  if (data.length === 0) return nodes;

  // Sort by value descending
  const sorted = [...data].sort((a, b) => b.value - a.value);

  let currentX = x;
  let currentY = y;
  let remainingWidth = width;
  let remainingHeight = height;
  let row: ChartDataPoint[] = [];
  let rowSum = 0;

  const layoutRow = (row: ChartDataPoint[], rowSum: number, isHorizontal: boolean) => {
    if (row.length === 0) return;

    if (isHorizontal) {
      const rowHeight = (remainingHeight * rowSum) / total;
      let currentXPos = currentX;

      row.forEach((item, index) => {
        const itemWidth = (remainingWidth * item.value) / rowSum;
        nodes.push({
          x: currentXPos,
          y: currentY,
          width: itemWidth,
          height: rowHeight,
          data: item,
          color: item.color || getColor(index, colors),
        });
        currentXPos += itemWidth;
      });

      currentY += rowHeight;
      remainingHeight -= rowHeight;
    } else {
      const rowWidth = (remainingWidth * rowSum) / total;
      let currentYPos = currentY;

      row.forEach((item, index) => {
        const itemHeight = (remainingHeight * item.value) / rowSum;
        nodes.push({
          x: currentX,
          y: currentYPos,
          width: rowWidth,
          height: itemHeight,
          data: item,
          color: item.color || getColor(index, colors),
        });
        currentYPos += itemHeight;
      });

      currentX += rowWidth;
      remainingWidth -= rowWidth;
    }
  };

  sorted.forEach((item) => {
    const isHorizontal = remainingWidth > remainingHeight;
    const aspectRatio = isHorizontal
      ? Math.max(remainingWidth / remainingHeight, remainingHeight / remainingWidth)
      : Math.max(remainingHeight / remainingWidth, remainingWidth / remainingHeight);

    row.push(item);
    rowSum += item.value;

    // Check if adding this item improves aspect ratio
    const newAspectRatio = isHorizontal
      ? Math.max(
          (remainingWidth * rowSum) / (remainingHeight * total),
          (remainingHeight * total) / (remainingWidth * rowSum)
        )
      : Math.max(
          (remainingHeight * rowSum) / (remainingWidth * total),
          (remainingWidth * total) / (remainingHeight * rowSum)
        );

    if (newAspectRatio > aspectRatio && row.length > 1) {
      // Layout previous row
      const lastItem = row.pop()!;
      rowSum -= lastItem.value;
      layoutRow(row, rowSum, isHorizontal);

      // Start new row with last item
      row = [lastItem];
      rowSum = lastItem.value;
    }
  });

  // Layout remaining row
  if (row.length > 0) {
    layoutRow(row, rowSum, remainingWidth > remainingHeight);
  }

  return nodes;
};

export const TreeMap: React.FC<TreeMapProps> = ({
  data,
  width = 400,
  height = 300,
  padding = 10,
  colors = defaultColors,
}) => {
  const chartWidth = width - padding * 2;
  const chartHeight = height - padding * 2;

  const nodes = squarify(data, padding, padding, chartWidth, chartHeight, colors);

  return (
    <View style={[styles.container, { width, height }]}>
      <Svg width={width} height={height}>
        {nodes.map((node, index) => {
          const fontSize = Math.min(node.width, node.height) / 8;
          const showLabel = node.width > 40 && node.height > 30;

          return (
            <G key={index}>
              <Rect
                x={node.x}
                y={node.y}
                width={node.width}
                height={node.height}
                fill={node.color}
                stroke="#fff"
                strokeWidth={2}
              />
              {showLabel && (
                <>
                  <SvgText
                    x={node.x + node.width / 2}
                    y={node.y + node.height / 2 - fontSize / 2}
                    fontSize={fontSize}
                    fill="#fff"
                    textAnchor="middle"
                    fontWeight="bold"
                  >
                    {node.data.label || ''}
                  </SvgText>
                  <SvgText
                    x={node.x + node.width / 2}
                    y={node.y + node.height / 2 + fontSize / 2}
                    fontSize={fontSize * 0.8}
                    fill="#fff"
                    textAnchor="middle"
                  >
                    {node.data.value}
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

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});

