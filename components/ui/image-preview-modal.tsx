import { ArrowLeftIcon, DownloadIcon, ImageIcon } from '@/components/svg';
import { downloadImageFromUri } from '@/utils/fileDownload';
import * as Sharing from 'expo-sharing';
import { WebView } from 'react-native-webview';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  BackHandler,
  Image,
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Gesture, GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated, { runOnJS, useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const MIN_SCALE = 1;
const MAX_SCALE = 4;
const STEP = 0.25;

export interface ImagePreviewContentProps {
  imageUri: string;
  title?: string;
  onClose: () => void;
  /** When false (e.g. parent modal hidden), transforms reset and back handler is inactive. */
  active?: boolean;
}

export function ImagePreviewContent({
  imageUri,
  title,
  onClose,
  active = true,
}: ImagePreviewContentProps) {
  const insets = useSafeAreaInsets();
  const [isDownloading, setIsDownloading] = useState(false);
  const [zoomScale, setZoomScale] = useState(1);
  const scale = useSharedValue(1);
  const savedScale = useSharedValue(1);
  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);
  const savedTranslateX = useSharedValue(0);
  const savedTranslateY = useSharedValue(0);

  const resetTransform = () => {
    scale.value = 1;
    savedScale.value = 1;
    translateX.value = 0;
    translateY.value = 0;
    savedTranslateX.value = 0;
    savedTranslateY.value = 0;
    setZoomScale(1);
  };

  useEffect(() => {
    if (!active) resetTransform();
  }, [active, imageUri]);

  useEffect(() => {
    if (!active) return;
    const backAction = () => {
      onClose();
      return true;
    };
    const backHandler = BackHandler.addEventListener('hardwareBackPress', backAction);
    return () => backHandler.remove();
  }, [active, onClose]);

  const zoomIn = () => {
    const nextScale = Math.min(MAX_SCALE, +(scale.value + STEP).toFixed(2));
    scale.value = nextScale;
    savedScale.value = nextScale;
    setZoomScale(nextScale);
  };

  const zoomOut = () => {
    const nextScale = Math.max(MIN_SCALE, +(scale.value - STEP).toFixed(2));
    scale.value = nextScale;
    savedScale.value = nextScale;
    if (nextScale <= 1) {
      translateX.value = 0;
      translateY.value = 0;
      savedTranslateX.value = 0;
      savedTranslateY.value = 0;
    }
    setZoomScale(nextScale);
  };

  const resetZoom = () => {
    resetTransform();
  };

  const pinchGesture = Gesture.Pinch()
    .onUpdate((event) => {
      const nextScale = Math.max(MIN_SCALE, Math.min(MAX_SCALE, savedScale.value * event.scale));
      scale.value = nextScale;
    })
    .onEnd(() => {
      savedScale.value = scale.value;
      runOnJS(setZoomScale)(+scale.value.toFixed(2));
      if (scale.value <= 1) {
        translateX.value = 0;
        translateY.value = 0;
        savedTranslateX.value = 0;
        savedTranslateY.value = 0;
      }
    });

  const panGesture = Gesture.Pan()
    .onUpdate((event) => {
      if (scale.value <= 1) return;
      translateX.value = savedTranslateX.value + event.translationX;
      translateY.value = savedTranslateY.value + event.translationY;
    })
    .onEnd(() => {
      if (scale.value <= 1) {
        translateX.value = 0;
        translateY.value = 0;
        savedTranslateX.value = 0;
        savedTranslateY.value = 0;
        return;
      }
      savedTranslateX.value = translateX.value;
      savedTranslateY.value = translateY.value;
    });

  const composedGesture = Gesture.Simultaneous(pinchGesture, panGesture);

  const animatedImageStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: translateX.value },
      { translateY: translateY.value },
      { scale: scale.value },
    ],
  }));

  const handleDownload = async () => {
    if (!imageUri || isDownloading) return;
    const fallback = `image_${Date.now()}.jpg`;
    const rawName = title?.trim() || fallback;
    const fileName = rawName.includes('.') ? rawName : `${rawName}.jpg`;
    setIsDownloading(true);
    try {
      await downloadImageFromUri(imageUri, fileName, (message, type) => {
        Alert.alert(type === 'error' ? 'Error' : 'Download', message);
      });
    } finally {
      setIsDownloading(false);
    }
  };

  // Detect document type / URL scheme so PDFs and bad URLs don't get fed to <Image>.
  const probe = `${title || ''} ${imageUri || ''}`.toLowerCase();
  const isPdf = /\.pdf(\?|$|#)/.test(probe) || probe.includes('application/pdf');
  const isRemote = /^https?:\/\//i.test(imageUri);
  const hasScheme = /^(https?|file|content|data):/i.test(imageUri);

  const openPdfExternally = async () => {
    try {
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(imageUri, {
          mimeType: 'application/pdf',
          dialogTitle: title || 'Open PDF',
          UTI: 'com.adobe.pdf',
        });
      } else {
        Alert.alert('Unavailable', 'No PDF viewer is available on this device.');
      }
    } catch {
      Alert.alert('Error', 'Could not open the PDF.');
    }
  };

  return (
    <View style={styles.container}>
      <View style={[styles.appHeader, { paddingTop: Math.max(insets.top, 0) + 0 }]}>
        <TouchableOpacity
          onPress={onClose}
          style={styles.backButton}
          accessibilityRole="button"
          accessibilityLabel="Go back"
        >
          <ArrowLeftIcon width={24} height={24} color="#FFFFFF" />
        </TouchableOpacity>
        <View style={styles.headerTextBlock}>
          <View style={styles.headerTitleRow}>
            <ImageIcon width={18} height={18} color="rgba(255, 255, 255, 0.9)" />
            <Text style={styles.headerTitle} numberOfLines={1}>
              {title || 'Preview'}
            </Text>
          </View>
          <Text style={styles.headerSubtitle}>Document preview · Pinch to zoom</Text>
        </View>
        <TouchableOpacity
          onPress={handleDownload}
          style={[styles.headerIconAction, (!imageUri || isDownloading) && styles.headerIconActionDisabled]}
          disabled={!imageUri || isDownloading}
          accessibilityRole="button"
          accessibilityLabel="Download image"
        >
          {isDownloading ? (
            <ActivityIndicator color="#FFFFFF" size="small" />
          ) : (
            <DownloadIcon width={22} height={22} color="#FFFFFF" />
          )}
        </TouchableOpacity>
      </View>

      <GestureHandlerRootView style={styles.gestureRoot}>
        <View style={styles.imageStage}>
          <View style={styles.body}>
            {!imageUri || !hasScheme ? (
              <View style={styles.docFallback}>
                <Text style={styles.docFallbackText}>Unable to load this document.</Text>
              </View>
            ) : isPdf ? (
              isRemote ? (
                <WebView
                  source={{ uri: `https://docs.google.com/gview?embedded=true&url=${encodeURIComponent(imageUri)}` }}
                  style={styles.docWeb}
                  originWhitelist={['*']}
                  javaScriptEnabled
                  domStorageEnabled
                  startInLoadingState
                />
              ) : (
                <View style={styles.docFallback}>
                  <Text style={styles.docFallbackTitle}>PDF document</Text>
                  <Text style={styles.docFallbackText} numberOfLines={2}>{title || 'document.pdf'}</Text>
                  <TouchableOpacity style={styles.docOpenBtn} onPress={openPdfExternally}>
                    <Text style={styles.docOpenBtnText}>Open PDF</Text>
                  </TouchableOpacity>
                </View>
              )
            ) : (
              <GestureDetector gesture={composedGesture}>
                <View style={styles.imageWrapper}>
                  <Animated.View style={[styles.imageTransformLayer, animatedImageStyle]}>
                    <Image
                      source={{ uri: imageUri }}
                      style={styles.image}
                      resizeMode="contain"
                    />
                  </Animated.View>
                </View>
              </GestureDetector>
            )}
          </View>
          <View style={[styles.zoomControls, { paddingBottom: Math.max(insets.bottom, 12) + 8 }]}>
            <TouchableOpacity
              onPress={zoomOut}
              style={[styles.zoomButton, zoomScale <= MIN_SCALE && styles.zoomButtonDisabled]}
              disabled={zoomScale <= MIN_SCALE}
              accessibilityRole="button"
              accessibilityLabel="Zoom out"
            >
              <Text style={styles.zoomButtonText}>−</Text>
            </TouchableOpacity>
            <View style={styles.zoomBadge}>
              <Text style={styles.zoomText}>{Math.round(zoomScale * 100)}%</Text>
            </View>
            <TouchableOpacity
              onPress={zoomIn}
              style={[styles.zoomButton, zoomScale >= MAX_SCALE && styles.zoomButtonDisabled]}
              disabled={zoomScale >= MAX_SCALE}
              accessibilityRole="button"
              accessibilityLabel="Zoom in"
            >
              <Text style={styles.zoomButtonText}>+</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={resetZoom}
              style={styles.resetButton}
              accessibilityRole="button"
              accessibilityLabel="Reset zoom"
            >
              <Text style={styles.resetButtonText}>Fit</Text>
            </TouchableOpacity>
          </View>
        </View>
      </GestureHandlerRootView>
    </View>
  );
}

interface ImagePreviewModalProps {
  visible: boolean;
  imageUri: string;
  title?: string;
  onClose: () => void;
}

export function ImagePreviewModal({
  visible,
  imageUri,
  title,
  onClose,
}: ImagePreviewModalProps) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <ImagePreviewContent
        imageUri={imageUri}
        title={title}
        onClose={onClose}
        active={visible}
      />
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0F172A',
  },
  appHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    paddingHorizontal: 8,
    paddingBottom: 12,
    backgroundColor: '#004080',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0, 51, 102, 0.35)',
  },
  backButton: {
    padding: 4,
  },
  headerTextBlock: {
    flex: 1,
    minWidth: 0,
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerTitle: {
    flex: 1,
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '600',
    minWidth: 0,
  },
  headerSubtitle: {
    marginTop: 2,
    marginLeft: 26,
    color: 'rgba(255, 255, 255, 0.8)',
    fontSize: 13,
    fontWeight: '400',
  },
  headerIconAction: {
    padding: 10,
    borderRadius: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.25)',
  },
  headerIconActionDisabled: {
    opacity: 0.45,
  },
  gestureRoot: {
    flex: 1,
  },
  imageStage: {
    flex: 1,
    backgroundColor: '#0B1120',
  },
  body: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 8,
  },
  imageWrapper: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  imageTransformLayer: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  docWeb: {
    flex: 1,
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    overflow: 'hidden',
  },
  docFallback: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    gap: 10,
  },
  docFallbackTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '700',
  },
  docFallbackText: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 14,
    textAlign: 'center',
  },
  docOpenBtn: {
    marginTop: 8,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 10,
    backgroundColor: '#004080',
  },
  docOpenBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  zoomControls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingTop: 12,
    backgroundColor: '#0F172A',
    borderTopWidth: 1,
    borderTopColor: 'rgba(0, 64, 128, 0.45)',
  },
  zoomButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#003366',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
  },
  zoomButtonDisabled: {
    opacity: 0.35,
  },
  zoomButtonText: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '600',
    lineHeight: 24,
  },
  zoomBadge: {
    minWidth: 52,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
  },
  zoomText: {
    color: '#E5E7EB',
    fontSize: 14,
    textAlign: 'center',
    fontWeight: '600',
  },
  resetButton: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.35)',
  },
  resetButtonText: {
    color: 'rgba(255, 255, 255, 0.92)',
    fontSize: 14,
    fontWeight: '600',
  },
});
