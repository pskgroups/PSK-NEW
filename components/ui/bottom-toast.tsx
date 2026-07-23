import React, { useEffect, useRef } from 'react';
import { Animated, Platform, StyleSheet, Text, View } from 'react-native';
import CheckCheckIcon from '../svg/CheckCheckIcon';
import Trash2Icon from '../svg/Trash2Icon';

export type BottomToastType = 'success' | 'error';

interface BottomToastProps {
  message: string | null;
  type: BottomToastType | null;
  onHide?: () => void;
  duration?: number;
}

export function BottomToast({
  message,
  type,
  onHide,
  duration = 2500,
}: BottomToastProps) {
  const anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (message && type) {
      Animated.spring(anim, {
        toValue: 1,
        useNativeDriver: true,
        tension: 60,
        friction: 8,
      }).start();

      const timer = setTimeout(() => {
        Animated.timing(anim, {
          toValue: 0,
          duration: 200,
          useNativeDriver: true,
        }).start(onHide);
      }, duration);

      return () => clearTimeout(timer);
    } else {
      anim.setValue(0);
    }
  }, [message, type, duration]);

  if (!message || !type) return null;

  const isSuccess = type === 'success';

  return (
    <View style={styles.container} pointerEvents="box-none">
      <Animated.View
        style={[
          styles.toast,
          {
            transform: [
              {
                translateY: anim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [80, 0],
                }),
              },
              {
                scale: anim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0.95, 1],
                }),
              },
            ],
            opacity: anim,
          },
        ]}
      >
        {/* Accent bar */}
        <View
          style={[
            styles.accent,
            { backgroundColor: isSuccess ? '#22C55E' : '#EF4444' },
          ]}
        />

        {/* Icon */}
        <View
          style={[
            styles.iconWrapper,
            {
              backgroundColor: isSuccess ? '#DCFCE7' : '#FEE2E2',
            },
          ]}
        >
          {isSuccess ? (
            <CheckCheckIcon width={18} height={18} color="#16A34A" />
          ) : (
            <Trash2Icon width={18} height={18} color="#DC2626" />
          )}
        </View>

        {/* Text */}
        <Text style={styles.text}>{message}</Text>
      </Animated.View>
    </View>
  );
}


const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: Platform.OS === 'ios' ? 40 : 24,
    left: 16,
    right: 16,
    alignItems: 'center',
  },

  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    paddingVertical: 14,
    paddingHorizontal: 16,
    width: '100%',

    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 10,
  },

  accent: {
    width: 4,
    height: '100%',
    borderRadius: 4,
    marginRight: 12,
  },

  iconWrapper: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },

  text: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
  },
});
