import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text, View, Easing } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

interface LoadingIndicatorProps {
  visible?: boolean;
  message?: string;
  size?: 'small' | 'medium' | 'large';
  backgroundColor?: string;
  overlay?: boolean;
}

const COLORS = ['#22C55E', '#F97316', '#3B82F6', '#8B5CF6', '#EC4899'];

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

function ColorSegmentSpinner({
  radius,
  strokeWidth,
}: {
  radius: number;
  strokeWidth: number;
}) {
  const rotateAnim = useRef(new Animated.Value(0)).current;
  const colorIndex = useRef(new Animated.Value(0)).current;

  const circumference = 2 * Math.PI * radius;
  const svgSize = (radius + strokeWidth) * 2;

  useEffect(() => {
    // Continuous smooth rotation
    Animated.loop(
      Animated.timing(rotateAnim, {
        toValue: 1,
        duration: 900,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    ).start();

    // Cycle through color indices — instant snap per step
    const colorSteps = COLORS.map((_, i) =>
      Animated.sequence([
        Animated.timing(colorIndex, {
          toValue: i,
          duration: 0,
          useNativeDriver: false,
        }),
        Animated.delay(180),
      ])
    );

    Animated.loop(Animated.sequence(colorSteps)).start();
  }, [rotateAnim, colorIndex]);

  const rotate = rotateAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  const strokeColor = colorIndex.interpolate({
    inputRange: COLORS.map((_, i) => i),
    outputRange: COLORS,
  });

  return (
    <Animated.View style={{ transform: [{ rotate }] }}>
      <Svg width={svgSize} height={svgSize}>
        {/* Background track */}
        <Circle
          cx={svgSize / 2}
          cy={svgSize / 2}
          r={radius}
          stroke="#E5E7EB"
          strokeWidth={strokeWidth}
          fill="none"
        />
        {/* Colored arc — 270° sweep */}
        <AnimatedCircle
          cx={svgSize / 2}
          cy={svgSize / 2}
          r={radius}
          stroke={strokeColor}
          strokeWidth={strokeWidth}
          fill="none"
          strokeDasharray={`${circumference * 0.75} ${circumference * 0.25}`}
          strokeLinecap="round"
          rotation={-90}
          origin={`${svgSize / 2}, ${svgSize / 2}`}
        />
      </Svg>
    </Animated.View>
  );
}

export default function LoadingIndicator({
  visible = true,
  message = 'Loading...',
  size = 'large',
  backgroundColor = 'rgba(0, 0, 0, 0.5)',
  overlay = true,
}: LoadingIndicatorProps) {
  const fadeValue = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(fadeValue, {
      toValue: visible ? 1 : 0,
      duration: visible ? 250 : 150,
      useNativeDriver: true,
    }).start();
  }, [visible, fadeValue]);

  if (!visible) return null;

  const getSpinnerSize = () => {
    if (size === 'small') return { radius: 14, strokeWidth: 3 };
    if (size === 'medium') return { radius: 20, strokeWidth: 4 };
    return { radius: 26, strokeWidth: 5 };
  };

  const { radius, strokeWidth } = getSpinnerSize();
  const containerSize = size === 'small' ? 80 : size === 'medium' ? 100 : 120;

  const content = (
    <Animated.View
      style={[
        styles.content,
        {
          opacity: fadeValue,
          minWidth: containerSize,
        },
      ]}
    >
      <ColorSegmentSpinner radius={radius} strokeWidth={strokeWidth} />
      {message && <Text style={styles.message}>{message}</Text>}
    </Animated.View>
  );

  if (overlay) {
    return (
      <Animated.View
        style={[styles.overlay, { backgroundColor, opacity: fadeValue }]}
      >
        {content}
      </Animated.View>
    );
  }

  return content;
}

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000,
  },
  content: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  message: {
    fontSize: 14,
    fontWeight: '600',
    marginTop: 14,
    textAlign: 'center',
    color: '#003366',
  },
});