import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  StyleSheet,
  Text,
  TouchableWithoutFeedback,
  View,
} from 'react-native';
import Svg, { Path } from 'react-native-svg';
import LockIcon from '../svg/LockIcon';

interface ModuleCardProps {
  name: string;
  Icon: React.ComponentType<any>;
  primaryColor?: string;
  secondaryColor?: string;
  iconColor?: string;
  iconBgColor?: string;
  description?: string;
  onPress: () => void;
  locked?: boolean;
}

// Helper function to convert hex to rgba
const hexToRgba = (hex: string, alpha: number): string => {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
};

const ModuleCard: React.FC<ModuleCardProps> = ({
  name,
  Icon,
  primaryColor = '#004080',
  secondaryColor = '#ffffff',
  iconColor = '#004080',
  iconBgColor = '#E3F2FD',
  description,
  onPress,
  locked = false,
}) => {
  const scale = useRef(new Animated.Value(1)).current;
  const opacity = useRef(new Animated.Value(1)).current;
  const rotateZ = useRef(new Animated.Value(0)).current;
  const iconScale = useRef(new Animated.Value(1)).current;
  const waveY1 = useRef(new Animated.Value(0)).current;
  const waveY2 = useRef(new Animated.Value(0)).current;
  const waveY3 = useRef(new Animated.Value(0)).current;
  const waveY4 = useRef(new Animated.Value(0)).current;
  const waveY5 = useRef(new Animated.Value(0)).current;
  const waveY6 = useRef(new Animated.Value(0)).current;
  const waveY7 = useRef(new Animated.Value(0)).current;
  const waveY8 = useRef(new Animated.Value(0)).current;
  const waveY9 = useRef(new Animated.Value(0)).current;
  const waveOpacity = useRef(new Animated.Value(0.3)).current;

  const onPressIn = () => {
    if (locked) return;
    Animated.parallel([
      Animated.spring(scale, {
        toValue: 0.93,
        useNativeDriver: true,
        speed: 12,
      }),
      Animated.timing(opacity, {
        toValue: 0.85,
        duration: 150,
        useNativeDriver: true,
      }),
      Animated.timing(rotateZ, {
        toValue: -2,
        duration: 150,
        useNativeDriver: true,
      }),
      Animated.spring(iconScale, {
        toValue: 0.9,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const onPressOut = () => {
    if (locked) return;
    Animated.parallel([
      Animated.spring(scale, {
        toValue: 1,
        useNativeDriver: true,
        speed: 12,
      }),
      Animated.timing(opacity, {
        toValue: 1,
        duration: 200,
        useNativeDriver: true,
      }),
      Animated.timing(rotateZ, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }),
      Animated.spring(iconScale, {
        toValue: 1,
        useNativeDriver: true,
      }),
    ]).start(onPress);
  };

  const rotate = rotateZ.interpolate({
    inputRange: [-2, 0],
    outputRange: ['-2deg', '0deg'],
  });

  // State to hold animated path values
  const [wavePath1, setWavePath1] = useState('M0,250 C100,200 200,180 300,200 C400,220 500,240 600,220 C700,200 800,190 900,210 C1000,230 1100,250 1200,240 L1200,300 L0,300 Z');
  const [wavePath2, setWavePath2] = useState('M0,260 C120,220 240,210 360,230 C480,250 600,270 720,250 C840,230 960,220 1080,240 C1120,250 1160,260 1200,255 L1200,300 L0,300 Z');
  const [wavePath3, setWavePath3] = useState('M0,270 C80,250 160,245 240,255 C320,265 400,275 480,265 C560,255 640,250 720,260 C800,270 880,275 960,270 C1000,268 1040,265 1080,268 C1120,271 1160,273 1200,270 L1200,300 L0,300 Z');

  // Wave animation effect - animate path Y coordinates for realistic wave motion
  useEffect(() => {
    // Create wave animations with different phases for realistic motion
    const createWaveAnimation = (waveValue: Animated.Value, duration: number, delay: number = 0) => {
      return Animated.loop(
        Animated.sequence([
          Animated.delay(delay),
          Animated.timing(waveValue, {
            toValue: 1,
            duration: duration,
            useNativeDriver: false,
          }),
          Animated.timing(waveValue, {
            toValue: 0,
            duration: duration,
            useNativeDriver: false,
          }),
        ])
      );
    };

    // Wave 1 animations - slow and smooth
    const wave1Anim1 = createWaveAnimation(waveY1, 3000, 0);
    const wave1Anim2 = createWaveAnimation(waveY2, 3200, 200);
    const wave1Anim3 = createWaveAnimation(waveY3, 2800, 400);

    // Wave 2 animations - medium speed
    const wave2Anim1 = createWaveAnimation(waveY4, 2500, 100);
    const wave2Anim2 = createWaveAnimation(waveY5, 2700, 300);
    const wave2Anim3 = createWaveAnimation(waveY6, 2300, 500);

    // Wave 3 animations - slightly faster
    const wave3Anim1 = createWaveAnimation(waveY7, 2000, 150);
    const wave3Anim2 = createWaveAnimation(waveY8, 2200, 350);
    const wave3Anim3 = createWaveAnimation(waveY9, 1800, 550);

    // Opacity animation
    const opacityAnimation = Animated.loop(
      Animated.sequence([
        Animated.timing(waveOpacity, {
          toValue: 0.35,
          duration: 4000,
          useNativeDriver: true,
        }),
        Animated.timing(waveOpacity, {
          toValue: 0.25,
          duration: 4000,
          useNativeDriver: true,
        }),
      ])
    );

    // Update path strings based on animated values
    const updatePaths = () => {
      // Get current values from animated values
      const getValue = (animValue: Animated.Value): number => {
        return (animValue as any)._value || 0;
      };

      // Wave 1 path - interpolate Y values
      const y1 = getValue(waveY1) * 30 - 15; // -15 to 15
      const y2 = getValue(waveY2) * 25 - 12; // -12 to 13
      const y3 = getValue(waveY3) * 35 - 17; // -17 to 18
      
      setWavePath1(
        `M0,${250 + y1} C100,${200 + y2} 200,${180 + y3} 300,${200 + y1} C400,${220 + y2} 500,${240 + y3} 600,${220 + y1} C700,${200 + y2} 800,${190 + y3} 900,${210 + y1} C1000,${230 + y2} 1100,${250 + y3} 1200,${240 + y1} L1200,300 L0,300 Z`
      );

      // Wave 2 path
      const y4 = getValue(waveY4) * 20 - 10;
      const y5 = getValue(waveY5) * 22 - 11;
      const y6 = getValue(waveY6) * 18 - 9;
      
      setWavePath2(
        `M0,${260 + y4} C120,${220 + y5} 240,${210 + y6} 360,${230 + y4} C480,${250 + y5} 600,${270 + y6} 720,${250 + y4} C840,${230 + y5} 960,${220 + y6} 1080,${240 + y4} C1120,${250 + y5} 1160,${260 + y6} 1200,${255 + y4} L1200,300 L0,300 Z`
      );

      // Wave 3 path
      const y7 = getValue(waveY7) * 15 - 7;
      const y8 = getValue(waveY8) * 17 - 8;
      const y9 = getValue(waveY9) * 13 - 6;
      
      setWavePath3(
        `M0,${270 + y7} C80,${250 + y8} 160,${245 + y9} 240,${255 + y7} C320,${265 + y8} 400,${275 + y9} 480,${265 + y7} C560,${255 + y8} 640,${250 + y9} 720,${260 + y7} C800,${270 + y8} 880,${275 + y9} 960,${270 + y7} C1000,${268 + y8} 1040,${265 + y9} 1080,${268 + y7} C1120,${271 + y8} 1160,${273 + y9} 1200,${270 + y7} L1200,300 L0,300 Z`
      );
    };

    // Listeners to update paths
    const listener1 = waveY1.addListener(() => updatePaths());
    const listener2 = waveY2.addListener(() => updatePaths());
    const listener3 = waveY3.addListener(() => updatePaths());
    const listener4 = waveY4.addListener(() => updatePaths());
    const listener5 = waveY5.addListener(() => updatePaths());
    const listener6 = waveY6.addListener(() => updatePaths());
    const listener7 = waveY7.addListener(() => updatePaths());
    const listener8 = waveY8.addListener(() => updatePaths());
    const listener9 = waveY9.addListener(() => updatePaths());

    // Start all animations
    wave1Anim1.start();
    wave1Anim2.start();
    wave1Anim3.start();
    wave2Anim1.start();
    wave2Anim2.start();
    wave2Anim3.start();
    wave3Anim1.start();
    wave3Anim2.start();
    wave3Anim3.start();
    opacityAnimation.start();

    return () => {
      wave1Anim1.stop();
      wave1Anim2.stop();
      wave1Anim3.stop();
      wave2Anim1.stop();
      wave2Anim2.stop();
      wave2Anim3.stop();
      wave3Anim1.stop();
      wave3Anim2.stop();
      wave3Anim3.stop();
      opacityAnimation.stop();
      waveY1.removeListener(listener1);
      waveY2.removeListener(listener2);
      waveY3.removeListener(listener3);
      waveY4.removeListener(listener4);
      waveY5.removeListener(listener5);
      waveY6.removeListener(listener6);
      waveY7.removeListener(listener7);
      waveY8.removeListener(listener8);
      waveY9.removeListener(listener9);
    };
  }, []);

  return (
    <TouchableWithoutFeedback onPressIn={onPressIn} onPressOut={onPressOut}>
      <Animated.View
        style={[
          styles.card,
          {
            transform: [
              { scale },
              { rotateZ: rotate },
            ],
            opacity,
            borderWidth: 0.5,
            borderColor: iconBgColor,
          },
        ]}
      >
        {/* Wave Animation Layer with SVG Curves - Infinite horizontal scrolling, fixed at bottom */}
        <Animated.View
          style={[
            styles.waveLayer,
            {
              opacity: waveOpacity,
            },
          ]}
        >
          {/* Wave 1 - Largest smooth flowing wave with animated path */}
          <View
            style={{
              position: 'absolute',
              bottom: 0,
              left: 0,
              right: 0,
              height: '50%',
            }}
          >
            <Svg
              width="100%"
              height="100%"
              style={styles.waveSvg}
              viewBox="0 0 1200 300"
              preserveAspectRatio="none"
            >
              <Path
                d={wavePath1}
                fill={hexToRgba(iconColor, 0.12)}
              />
            </Svg>
          </View>

          {/* Wave 2 - Medium smooth wave with animated path */}
          <View
            style={{
              position: 'absolute',
              bottom: 0,
              left: 0,
              right: 0,
              height: '45%',
            }}
          >
            <Svg
              width="100%"
              height="100%"
              style={styles.waveSvg}
              viewBox="0 0 1200 300"
              preserveAspectRatio="none"
            >
              <Path
                d={wavePath2}
                fill={hexToRgba(iconColor, 0.08)}
              />
            </Svg>
          </View>

          {/* Wave 3 - Subtle accent wave with animated path */}
          <View
            style={{
              position: 'absolute',
              bottom: 0,
              left: 0,
              right: 0,
              height: '40%',
            }}
          >
            <Svg
              width="100%"
              height="100%"
              style={styles.waveSvg}
              viewBox="0 0 1200 300"
              preserveAspectRatio="none"
            >
              <Path
                d={wavePath3}
                fill={hexToRgba(iconColor, 0.06)}
              />
            </Svg>
          </View>
        </Animated.View>

        {/* Content Container */}
        <View style={styles.content}>
          <Animated.View
            style={[
              styles.iconWrapper,
              {
                backgroundColor: iconBgColor,
                transform: [{ scale: iconScale }],
              },
            ]}
          >
            <View style={[styles.iconInner, { backgroundColor: iconBgColor }]}>
              <Icon width={24} height={24} color={iconColor} />
            </View>
          </Animated.View>
          <Text style={[styles.title, { color: '#1F2937' }]}>
            {name}
          </Text>
          {description && (
            <Text style={[styles.description, { color: '#6B7280' }]}>
              {description}
            </Text>
          )}
          {locked && (
            <View style={styles.lockBadge}>
              <LockIcon width={14} height={14} color="#9CA3AF" />
            </View>
          )}
        </View>

      </Animated.View>
    </TouchableWithoutFeedback>
  );
};

export default React.memo(ModuleCard);

const styles = StyleSheet.create({
  card: {
    width: '48%',
    aspectRatio: 0.85,
    borderRadius: 24,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    backgroundColor: '#FFFFFF',
    elevation: 1,
  },
  waveLayer: {
    ...StyleSheet.absoluteFillObject,
    overflow: 'hidden',
    bottom: 0,
  },
  waveSvg: {
    position: 'absolute',
    bottom: 0,
    left: 0,
  },
  content: {
    flex: 1,
    alignItems: 'flex-start',
    justifyContent: 'flex-start',
    padding: 16,
    zIndex: 10,
    minHeight: 0,
  },
  iconWrapper: {
    width: 48,
    height: 48,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12
  },
  iconInner: {
    width: 40,
    height: 40,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 15,
    fontWeight: '700',
    textAlign: 'left',
    letterSpacing: 0.3,
    marginBottom: 4,
  },
  description: {
    fontSize: 12,
    fontWeight: '400',
    textAlign: 'left',
    lineHeight: 16,
    marginTop: 2,
    flexShrink: 1,
  },
  lockBadge: {
    position: 'absolute',
    top: 12,
    right: 12,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    zIndex: 20,
  },
});