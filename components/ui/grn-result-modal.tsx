import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Animated, Modal, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import CheckCircle2Icon from '../svg/CheckCircle2Icon';
import XCircleIcon from '../svg/XCircleIcon';

interface GRNResultModalProps {
  visible: boolean;
  type: 'loading' | 'success' | 'error';
  title: string;
  message: string;
  /** Optional error details shown when user taps "Show details" (error type only) */
  errorDetails?: string;
  onOk?: () => void;
}

const DETAILS_MAX_HEIGHT = 150;

export function GRNResultModal({
  visible,
  type,
  title,
  message,
  errorDetails,
  onOk,
}: GRNResultModalProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [showDetails, setShowDetails] = useState(false);
  const scaleAnim = useRef(new Animated.Value(0)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const pulseLoopRef = useRef<Animated.CompositeAnimation | null>(null);

  useEffect(() => {
    // Reset loading state and details when modal becomes visible
    if (visible) {
      setIsLoading(false);
      setShowDetails(false);
    }
  }, [visible]);

  useEffect(() => {
    if (visible) {
      // Ensure content is visible even if the entrance animation does not run (e.g. after heavy sync work)
      opacityAnim.setValue(1);
      scaleAnim.setValue(1);

      // Icon animation (skip icon scale for loading)
      Animated.parallel([
        Animated.spring(scaleAnim, {
          toValue: 1,
          tension: 50,
          friction: 7,
          useNativeDriver: true,
        }),
        Animated.timing(opacityAnim, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
      ]).start();

      if (type === 'loading') {
        pulseAnim.setValue(1);
        if (pulseLoopRef.current) {
          pulseLoopRef.current.stop();
          pulseLoopRef.current = null;
        }
      } else if (type === 'success') {
        // Success icon background pulse animation
        pulseAnim.setValue(1);
        // Stop any existing pulse animation
        if (pulseLoopRef.current) {
          pulseLoopRef.current.stop();
        }
        
        const createPulseAnimation = () => {
          return Animated.sequence([
            Animated.timing(pulseAnim, {
              toValue: 1.15,
              duration: 600,
              useNativeDriver: true,
            }),
            Animated.timing(pulseAnim, {
              toValue: 1,
              duration: 600,
              useNativeDriver: true,
            }),
          ]);
        };

        pulseLoopRef.current = Animated.loop(createPulseAnimation());
        pulseLoopRef.current.start();
      } else if (type === 'error') {
        // Error icon background pulse animation
        pulseAnim.setValue(1);
        // Stop any existing pulse animation
        if (pulseLoopRef.current) {
          pulseLoopRef.current.stop();
        }
        
        const createPulseAnimation = () => {
          return Animated.sequence([
            Animated.timing(pulseAnim, {
              toValue: 1.15,
              duration: 600,
              useNativeDriver: true,
            }),
            Animated.timing(pulseAnim, {
              toValue: 1,
              duration: 600,
              useNativeDriver: true,
            }),
          ]);
        };

        pulseLoopRef.current = Animated.loop(createPulseAnimation());
        pulseLoopRef.current.start();
      }
    } else {
      // Reset animations when modal closes
      scaleAnim.setValue(0);
      opacityAnim.setValue(0);
      pulseAnim.setValue(1);
      // Stop pulse animation
      if (pulseLoopRef.current) {
        pulseLoopRef.current.stop();
        pulseLoopRef.current = null;
      }
    }
  }, [visible, type]);

  const isSuccess = type === 'success';
  const isLoadingType = type === 'loading';

  return (
    <Modal
      visible={visible}
      transparent={true}
      animationType="fade"
      onRequestClose={isLoadingType ? undefined : onOk}
    >
      <View style={styles.modalOverlay}>
        <Animated.View
          style={[
            styles.modalContainer,
            {
              opacity: opacityAnim,
              transform: [{ scale: scaleAnim }],
            },
          ]}
        >
          {isLoadingType ? (
            <View style={[styles.modalIconContainer, styles.modalIconContainerLoading]}>
              <ActivityIndicator size="large" color="#004080" />
            </View>
          ) : (
            <Animated.View
              style={[
                styles.modalIconContainer,
                isSuccess ? styles.modalIconContainerSuccess : styles.modalIconContainerError,
                {
                  transform: [{ scale: pulseAnim }],
                },
              ]}
            >
              <Animated.View
                style={{
                  transform: [{ scale: scaleAnim }],
                }}
              >
                {isSuccess ? (
                  <CheckCircle2Icon width={64} height={64} color="#10B981" />
                ) : (
                  <XCircleIcon width={64} height={64} color="#EF4444" />
                )}
              </Animated.View>
            </Animated.View>
          )}

          <Text style={styles.modalTitle}>{title}</Text>
          <Text style={styles.modalMessage}>{message}</Text>

          {type === 'error' && errorDetails != null && errorDetails !== '' && (
            <>
              <TouchableOpacity
                style={styles.showDetailsButton}
                onPress={() => setShowDetails((prev) => !prev)}
                activeOpacity={0.8}
              >
                <Text style={styles.showDetailsButtonText}>
                  {showDetails ? 'Hide details' : 'Show details'}
                </Text>
              </TouchableOpacity>
              {showDetails && (
                <ScrollView
                  style={styles.detailsScroll}
                  contentContainerStyle={styles.detailsScrollContent}
                  nestedScrollEnabled
                  showsVerticalScrollIndicator={true}
                >
                  <Text style={styles.detailsText}>{errorDetails}</Text>
                </ScrollView>
              )}
            </>
          )}

          {!isLoadingType && onOk != null && (
            <TouchableOpacity
              style={[
                styles.modalButton,
                isSuccess ? styles.modalButtonSuccess : styles.modalButtonError,
                isLoading && styles.modalButtonDisabled,
              ]}
              onPress={async () => {
                if (isLoading) return;
                setIsLoading(true);
                await new Promise(resolve => setTimeout(resolve, 300));
                onOk();
              }}
              activeOpacity={0.8}
              disabled={isLoading}
            >
              {isLoading ? (
                <ActivityIndicator color="#FFFFFF" size="small" />
              ) : (
                <Text style={styles.modalButtonText}>OK</Text>
              )}
            </TouchableOpacity>
          )}
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 32,
    width: '100%',
    maxWidth: 400,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 10,
    zIndex: 2,
  },
  modalIconContainer: {
    width: 100,
    height: 100,
    borderRadius: 50,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  modalIconContainerSuccess: {
    backgroundColor: '#D1FAE5',
  },
  modalIconContainerError: {
    backgroundColor: '#FEE2E2',
  },
  modalIconContainerLoading: {
    backgroundColor: '#EFF6FF',
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#1F2937',
    marginBottom: 12,
    textAlign: 'center',
  },
  modalMessage: {
    fontSize: 16,
    color: '#6B7280',
    textAlign: 'center',
    marginBottom: 8,
    lineHeight: 24,
  },
  showDetailsButton: {
    alignSelf: 'center',
    paddingVertical: 8,
    paddingHorizontal: 16,
    marginBottom: 8,
  },
  showDetailsButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#EF4444',
    textDecorationLine: 'underline',
  },
  detailsScroll: {
    maxHeight: DETAILS_MAX_HEIGHT,
    width: '100%',
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: 8,
    backgroundColor: '#FEF2F2',
  },
  detailsScrollContent: {
    padding: 12,
  },
  detailsText: {
    fontSize: 13,
    color: '#991B1B',
    lineHeight: 20,
  },
  modalButton: {
    width: '100%',
    paddingVertical: 14,
    paddingHorizontal: 32,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalButtonSuccess: {
    backgroundColor: '#10B981',
  },
  modalButtonError: {
    backgroundColor: '#EF4444',
  },
  modalButtonDisabled: {
    opacity: 0.7,
  },
  modalButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
});

