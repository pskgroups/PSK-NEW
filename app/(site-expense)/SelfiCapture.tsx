import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Image, ActivityIndicator } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';

interface SelfieCaptureProps {
  onClose: () => void;
  onCapture: (selfieData: string) => void;
  approverName: string;
  actionType: 'approve' | 'reject';
}

export function SelfieCapture({ onClose, onCapture, approverName, actionType }: SelfieCaptureProps) {
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [isCameraReady, setIsCameraReady] = useState(false);

  useEffect(() => {
    // Simulate camera starting
    const timer = setTimeout(() => {
      setIsCameraReady(true);
    }, 1000);
    return () => clearTimeout(timer);
  }, []);

  const capturePhoto = () => {
    // In a real React Native app we'd use expo-camera
    // Here we'll simulate capturing a photo with a placeholder
    setCapturedImage('https://via.placeholder.com/400x300.png?text=Selfie+Captured');
  };

  const retakePhoto = () => {
    setCapturedImage(null);
    setIsCameraReady(false);
    const timer = setTimeout(() => {
      setIsCameraReady(true);
    }, 800);
    return () => clearTimeout(timer);
  };

  const confirmCapture = () => {
    if (capturedImage) {
      onCapture(capturedImage);
    }
  };

  const isApprove = actionType === 'approve';

  return (
    <View style={styles.overlay}>
      <View style={styles.modalContent}>
        {/* Header */}
        <View style={[styles.header, { backgroundColor: isApprove ? '#16a34a' : '#dc2626' }]}>
          <View style={styles.headerInfo}>
            <Text style={styles.headerTitle}>Selfie Verification</Text>
            <Text style={styles.headerSub}>
              {isApprove ? 'Approving' : 'Rejecting'} as {approverName}
            </Text>
          </View>
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <Text style={styles.closeIcon}>✕</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.body}>
          {/* Camera Instructions */}
          {!capturedImage && (
            <View style={styles.instructionBox}>
              <Text style={styles.instructionTitle}>📸 Position yourself clearly in frame</Text>
              <View style={styles.instructionList}>
                <Text style={styles.instructionItem}>• Ensure good lighting</Text>
                <Text style={styles.instructionItem}>• Face the camera directly</Text>
                <Text style={styles.instructionItem}>• Remove sunglasses/mask</Text>
              </View>
            </View>
          )}

          {/* Video/Image Display */}
          <View style={styles.cameraPreview}>
            {!capturedImage ? (
              <View style={styles.cameraFrame}>
                {/* Face guide overlay */}
                <View style={styles.faceGuideWrapper}>
                  <View style={styles.faceGuide} />
                </View>
                {!isCameraReady && (
                  <View style={styles.loadingOverlay}>
                    <ActivityIndicator size="large" color="#ffffff" style={{ marginBottom: 8 }} />
                    <Text style={styles.loadingText}>Starting camera...</Text>
                  </View>
                )}
              </View>
            ) : (
              <View style={styles.imageContainer}>
                <Image source={{ uri: capturedImage }} style={styles.capturedImage} />
                <View style={styles.capturedBadge}>
                  <Text style={styles.capturedBadgeIcon}>✅</Text>
                  <Text style={styles.capturedBadgeText}>Captured</Text>
                </View>
              </View>
            )}
          </View>

          {/* Action Buttons */}
          <View style={styles.actionsContainer}>
            {!capturedImage ? (
              <TouchableOpacity
                onPress={capturePhoto}
                disabled={!isCameraReady}
                style={[styles.captureButton, !isCameraReady && styles.captureButtonDisabled]}
              >
                <Text style={styles.buttonIcon}>📷</Text>
                <Text style={styles.captureButtonText}>Capture Selfie</Text>
              </TouchableOpacity>
            ) : (
              <View style={styles.confirmActionsRow}>
                <TouchableOpacity onPress={retakePhoto} style={styles.retakeButton}>
                  <Text style={styles.buttonIcon}>🔄</Text>
                  <Text style={styles.retakeButtonText}>Retake</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={confirmCapture}
                  style={[styles.confirmButton, { backgroundColor: isApprove ? '#16a34a' : '#dc2626' }]}
                >
                  <Text style={styles.buttonIcon}>✅</Text>
                  <Text style={styles.confirmButtonText}>Confirm Approval</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>

          {/* Disclaimer */}
          <View style={styles.disclaimerBox}>
            <Text style={styles.disclaimerText}>
              🔒 Your selfie is captured for approval verification and accountability purposes only
            </Text>
          </View>
        </View>
      </View>
    </View>
  );
}

export default function SelfieCapturePage() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    approverName?: string;
    actionType?: 'approve' | 'reject';
  }>();

  const approverName = (params.approverName as string) || 'Approver';
  const actionType: 'approve' | 'reject' =
    params.actionType === 'reject' ? 'reject' : 'approve';

  return (
    <SelfieCapture
      approverName={approverName}
      actionType={actionType}
      onClose={() => router.back()}
      onCapture={() => {
        router.back();
      }}
    />
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.95)',
    zIndex: 100,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  modalContent: {
    width: '100%',
    maxWidth: 400,
    backgroundColor: '#ffffff',
    borderRadius: 16,
    overflow: 'hidden',
  },
  header: {
    padding: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerInfo: {
    flex: 1,
  },
  headerTitle: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '600',
  },
  headerSub: {
    color: 'rgba(255, 255, 255, 0.9)',
    fontSize: 14,
    marginTop: 4,
  },
  closeButton: {
    padding: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 8,
  },
  closeIcon: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '600',
  },
  body: {
    padding: 16,
  },
  instructionBox: {
    backgroundColor: '#eff6ff',
    borderColor: '#bfdbfe',
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    marginBottom: 16,
  },
  instructionTitle: {
    color: '#1e3a8a',
    fontSize: 14,
    fontWeight: '700',
  },
  instructionList: {
    marginTop: 8,
    marginLeft: 8,
  },
  instructionItem: {
    color: '#1e40af',
    fontSize: 12,
    marginTop: 4,
  },
  cameraPreview: {
    backgroundColor: '#111827',
    borderRadius: 12,
    overflow: 'hidden',
    aspectRatio: 4 / 3,
    marginBottom: 16,
  },
  cameraFrame: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  faceGuideWrapper: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
  },
  faceGuide: {
    width: 192,
    height: 256,
    borderWidth: 4,
    borderColor: 'rgba(255, 255, 255, 0.5)',
    borderRadius: 100,
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#111827',
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    color: '#ffffff',
    fontSize: 14,
  },
  imageContainer: {
    flex: 1,
  },
  capturedImage: {
    flex: 1,
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  capturedBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: '#22c55e',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 16,
  },
  capturedBadgeIcon: {
    fontSize: 10,
    marginRight: 4,
  },
  capturedBadgeText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '500',
  },
  actionsContainer: {
    marginBottom: 16,
  },
  captureButton: {
    backgroundColor: '#2563eb',
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 12,
    borderRadius: 12,
  },
  captureButtonDisabled: {
    backgroundColor: '#e5e7eb',
  },
  buttonIcon: {
    fontSize: 16,
    marginRight: 8,
  },
  captureButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '500',
  },
  confirmActionsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  retakeButton: {
    flex: 1,
    backgroundColor: '#e5e7eb',
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 10,
    borderRadius: 12,
  },
  retakeButtonText: {
    color: '#374151',
    fontSize: 14,
    fontWeight: '500',
  },
  confirmButton: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 10,
    borderRadius: 12,
  },
  confirmButtonText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '500',
    textAlign: 'center',
    flexShrink: 1,
  },
  disclaimerBox: {
    backgroundColor: '#f9fafb',
    padding: 12,
    borderRadius: 8,
  },
  disclaimerText: {
    color: '#4b5563',
    fontSize: 12,
    textAlign: 'center',
  },
});
