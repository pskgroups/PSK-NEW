import { useNetworkStatus } from '@/hooks/useNetworkStatus';
import { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import CheckCircle2Icon from '../svg/CheckCircle2Icon';
import WifiOffIcon from '../svg/WifiOffIcon';
import XIcon from '../svg/XIcon';

export default function NetworkStatusIndicator() {
  const { isConnected } = useNetworkStatus();
  const insets = useSafeAreaInsets();

  // Start from bottom (hidden)
  const translateY = useRef(new Animated.Value(80)).current;
  const opacity = useRef(new Animated.Value(0)).current;

  const prevConnection = useRef<boolean | null>(null);
  const hideTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [showSuccess, setShowSuccess] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    // Initial render
    if (prevConnection.current === null) {
      prevConnection.current = isConnected;
      return;
    }

    // Went offline
    if (!isConnected) {
      setDismissed(false);
      setShowSuccess(false);
      showBanner();
    }

    // Back online
    if (isConnected && prevConnection.current === false) {
      setDismissed(false);
      setShowSuccess(true);
      showBanner();

      // Auto hide after 2 sec
      if (hideTimeoutRef.current) clearTimeout(hideTimeoutRef.current);
      hideTimeoutRef.current = setTimeout(() => {
        hideTimeoutRef.current = null;
        hideBanner();
      }, 2000);
    }

    prevConnection.current = isConnected;
  }, [isConnected]);

  const showBanner = () => {
    Animated.parallel([
      Animated.timing(translateY, {
        toValue: 0,
        duration: 250,
        useNativeDriver: true,
      }),
      Animated.timing(opacity, {
        toValue: 1,
        duration: 250,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const handleClose = () => {
    if (hideTimeoutRef.current) {
      clearTimeout(hideTimeoutRef.current);
      hideTimeoutRef.current = null;
    }
    setDismissed(true);
    hideBanner();
  };

  const hideBanner = () => {
    Animated.parallel([
      Animated.timing(translateY, {
        toValue: 80,
        duration: 200,
        useNativeDriver: true,
      }),
      Animated.timing(opacity, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start();
  };

  // Don't show anything if connected and no success message, or user dismissed
  if (dismissed || (isConnected && !showSuccess)) return null;

  return (
    <SafeAreaView edges={['bottom']} style={styles.safeAreaWrap}>
      <Animated.View
        style={[
          styles.container,
          showSuccess ? styles.success : styles.error,
          {
            paddingBottom: Math.max(
              insets.bottom,
              Platform.OS === 'ios' ? 16 : 12
            ),
            transform: [{ translateY }],
            opacity,
          },
        ]}
      >
        <View style={styles.appBar}>
          <View style={styles.iconContainer}>
            {showSuccess ? (
              <CheckCircle2Icon width={20} height={20} color="#FFFFFF" />
            ) : (
              <WifiOffIcon width={20} height={20} color="#FFFFFF" />
            )}
          </View>

          <View style={styles.textContainer}>
            <Text style={styles.text}>
              {showSuccess ? 'Back Online' : 'No Internet Connection'}
            </Text>
            {!showSuccess && (
              <Text style={styles.subtext}>
                Please check your network settings
              </Text>
            )}
          </View>

          <TouchableOpacity
            onPress={handleClose}
            style={styles.closeButton}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            accessibilityRole="button"
            accessibilityLabel="Dismiss"
          >
            <XIcon width={20} height={20} color="#FFFFFF" />
          </TouchableOpacity>
        </View>
      </Animated.View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: 0, // ✅ moved to bottom
    left: 0,
    right: 0,
    zIndex: 10000,

    // Shadow (top direction since it's bottom banner)
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: -4 },
    elevation: 8,
  },
  safeAreaWrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 10000,
  },
  error: {
    backgroundColor: '#EF4444',
  },
  success: {
    backgroundColor: '#16A34A',
  },
  appBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 12,
    paddingHorizontal: 16,
  },
  iconContainer: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  textContainer: {
    flex: 1,
    justifyContent: 'center',
  },
  text: {
    color: '#FFF',
    fontSize: 15,
    fontWeight: '600',
    letterSpacing: 0.2,
    marginBottom: 2,
  },
  subtext: {
    color: 'rgba(255, 255, 255, 0.9)',
    fontSize: 12,
    fontWeight: '400',
    letterSpacing: 0.1,
  },
  closeButton: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
  },
});